'use client';

import { useEntries } from '@/context/EntriesContext';
import { useEmotions } from '@/hooks/useEmotions';
import { format, subDays, isSameDay, parseISO } from 'date-fns';
import { Tooltip } from 'react-tooltip';
import { FaHome, FaBriefcase, FaGraduationCap, FaTree, FaMapMarkerAlt } from 'react-icons/fa';
import { useState, useEffect, useRef } from 'react';
import { ComponentType } from 'react';

const HomeIcon = FaHome as ComponentType<{ className?: string }>;
const WorkIcon = FaBriefcase as ComponentType<{ className?: string }>;
const SchoolIcon = FaGraduationCap as ComponentType<{ className?: string }>;
const OutdoorsIcon = FaTree as ComponentType<{ className?: string }>;
const OtherIcon = FaMapMarkerAlt as ComponentType<{ className?: string }>;

const locationIcons: Record<string, JSX.Element> = {
  HOME: <HomeIcon className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600 dark:text-gray-300" />,
  WORK: <WorkIcon className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600 dark:text-gray-300" />,
  SCHOOL: <SchoolIcon className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600 dark:text-gray-300" />,
  OUTDOORS: <OutdoorsIcon className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600 dark:text-gray-300" />,
  OTHER: <OtherIcon className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600 dark:text-gray-300" />
};

const locationLegend = [
  { icon: <HomeIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />, label: 'Home' },
  { icon: <WorkIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />, label: 'Work' },
  { icon: <SchoolIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />, label: 'School' },
  { icon: <OutdoorsIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />, label: 'Outdoors' },
  { icon: <OtherIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />, label: 'Other' }
];

const getLocationIcon = (location: string) => {
  const normalizedLocation = location.toUpperCase();
  return locationIcons[normalizedLocation] || locationIcons.OTHER;
};

// Show fewer entries on mobile to prevent overcrowding
const MAX_VISIBLE_ENTRIES = {
  mobile: 3,
  desktop: 4
};

export default function EmotionJourney() {
  const { entries } = useEntries();
  const { emotions } = useEmotions();
  const daysToShow = 5; // Show last 5 days
  const [isMobile, setIsMobile] = useState(false);
  const [expandedDays, setExpandedDays] = useState<number[]>([]);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Set up viewport width listener
  useEffect(() => {
    const checkViewport = () => {
      const mobile = window.innerWidth < 640;
      setIsMobile(mobile);
      setShowSwipeHint(mobile);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      setExpandedDays([]);
    };
  }, []);

  // Hide swipe hint after 3s or on scroll
  useEffect(() => {
    if (!isMobile || !showSwipeHint) return;
    const timeout = setTimeout(() => setShowSwipeHint(false), 3000);
    const handleScroll = () => setShowSwipeHint(false);
    const node = scrollRef.current;
    if (node) node.addEventListener('scroll', handleScroll);
    return () => {
      clearTimeout(timeout);
      if (node) node.removeEventListener('scroll', handleScroll);
    };
  }, [isMobile, showSwipeHint]);

  const toggleDayExpansion = (dayIndex: number) => {
    setExpandedDays(prev => 
      prev.includes(dayIndex) 
        ? prev.filter(d => d !== dayIndex)
        : [...prev, dayIndex]
    );
  };

  // Get the last 5 days of entries
  const weekEntries = Array.from({ length: daysToShow }).map((_, index) => {
    const date = subDays(new Date(), index);
    const dayEntries = entries
      .filter(e => isSameDay(parseISO(e.timestamp), date))
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp)); // Sort by time ascending

    return {
      date,
      entries: dayEntries,
      hasMore: dayEntries.length > MAX_VISIBLE_ENTRIES.desktop
    };
  }).reverse(); // Show oldest to newest

  // Get emotion color mapping
  const getEmotionColor = (emotionName: string) => {
    const emotion = emotions.find(e => 
      e.name.toLowerCase() === emotionName.toLowerCase()
    );
    return emotion?.color || '#9333ea'; // Default to purple if not found
  };

  const getTooltipContent = (entry: any, hasMore?: boolean, totalEntries?: number) => {
    if (!entry) return 'No entries on this day';

    const emotion = emotions.find(e => e.name === entry.emotion);
    let content = `${format(parseISO(entry.timestamp), 'h:mm a')}\n${emotion?.displayName || entry.emotion}\n${entry.summary}`;
    
    if (hasMore) {
      content += `\n\n+${totalEntries! - MAX_VISIBLE_ENTRIES.desktop} more entries this day`;
    }
    
    return content;
  };

  return (
    <div className="bg-white dark:bg-dark-card rounded-lg p-6 shadow-sm dark:shadow-md theme-transition">
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-4 dark:text-white">Your Emotion Journey</h2>
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm text-gray-600 dark:text-gray-300 min-w-0">
          {locationLegend.map((item, index) => (
            <div key={index} className="flex items-center gap-1">
              {item.icon}
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="w-full sm:overflow-visible overflow-x-auto emotion-journey-scrollbar show-scrollbar-mobile" ref={scrollRef}>
        {/* Swipe to scroll hint (mobile only) */}
        {isMobile && showSwipeHint && (
          <div className="swipe-scroll-hint-mobile" data-testid="swipe-scroll-hint">
            <svg
              className="swipe-arrow"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M9 18L15 12L9 6"
                stroke="#9333ea"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
        <div className="relative sm:min-w-0 min-w-[500px]">
          {/* Timeline line */}
          <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-purple-200 dark:bg-purple-900/50 transform -translate-y-1/2" />
          
          {/* Days */}
          <div className="relative flex justify-between items-center px-2 sm:px-4">
            {weekEntries.map((day, dayIndex) => (
              <div key={dayIndex} className="flex flex-col items-center">
                {/* Date label */}
                <div className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 mb-1">
                  {format(day.date, 'EEE')}
                </div>
                
                {/* Entries for the day */}
                <div className="relative">
                  {day.entries.length > 0 ? (
                    <div className="flex items-center gap-1 sm:gap-2">
                      {day.entries
                        .slice(0, expandedDays.includes(dayIndex) ? undefined : (isMobile ? MAX_VISIBLE_ENTRIES.mobile : MAX_VISIBLE_ENTRIES.desktop))
                        .map((entry, entryIndex) => (
                          <div
                            key={entryIndex}
                            className="relative"
                            data-tooltip-id={`entry-${dayIndex}-${entryIndex}`}
                            data-testid={`entry-${dayIndex}-${entryIndex}`}
                          >
                            {/* Emotion circle with location icon */}
                            <div
                              className="w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border-2"
                              style={{
                                backgroundColor: `${getEmotionColor(entry.emotion)}20`,
                                borderColor: getEmotionColor(entry.emotion)
                              }}
                            >
                              {getLocationIcon(entry.location)}
                            </div>
                            
                            <Tooltip
                              id={`entry-${dayIndex}-${entryIndex}`}
                              place="top"
                              content={getTooltipContent(entry)}
                              className="max-w-[200px] sm:max-w-xs whitespace-pre-line text-xs sm:text-sm"
                            />
                          </div>
                      ))}
                      {day.hasMore && !expandedDays.includes(dayIndex) && (
                        <button
                          onClick={() => toggleDayExpansion(dayIndex)}
                          className="absolute -right-1 -bottom-1 bg-purple-500 hover:bg-purple-600 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center transition-colors"
                        >
                          +{day.entries.length - (isMobile ? MAX_VISIBLE_ENTRIES.mobile : MAX_VISIBLE_ENTRIES.desktop)}
                        </button>
                      )}
                      {expandedDays.includes(dayIndex) && (
                        <button
                          onClick={() => toggleDayExpansion(dayIndex)}
                          className="absolute -right-1 -bottom-1 bg-gray-500 hover:bg-gray-600 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center transition-colors"
                          aria-label="Collapse entries"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ) : (
                    // Empty circle for days with no entries
                    <div 
                      className="w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
                      data-tooltip-id={`empty-${dayIndex}`}
                    >
                      <Tooltip
                        id={`empty-${dayIndex}`}
                        place="top"
                        content={getTooltipContent(null)}
                        className="max-w-[200px] sm:max-w-xs whitespace-pre-line text-xs sm:text-sm"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
} 