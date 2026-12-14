'use client';

import { useMemo, useEffect, useState } from 'react';
import { useEntries } from '@/context/EntriesContext';
import { useAuth } from '@/context/AuthContext';
import { parseISO, subDays, format, isSameDay } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';

const StarIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z" />
  </svg>
);

interface DayData {
  date: Date;
  count: number;
  isJoinDate?: boolean;
}

export default function ActivityCalendar() {
  const { entries } = useEntries();
  const { user } = useAuth();
  const [isMobile, setIsMobile] = useState(false);
  
  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640); // sm breakpoint in Tailwind
    };
    
    // Initial check
    checkMobile();
    
    // Listen for resize events
    window.addEventListener('resize', checkMobile);
    
    // Cleanup
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // Set days to show based on screen size
  const daysToShow = isMobile ? 60 : 90;
  
  const calendarData = useMemo(() => {
    const now = new Date();
    const days: DayData[] = [];
    const joinDate = user?.metadata.creationTime ? new Date(user.metadata.creationTime) : null;
    
    // Create array of days based on screen size
    for (let i = 0; i < daysToShow; i++) {
      const date = subDays(now, i);
      days.push({
        date,
        count: 0,
        isJoinDate: joinDate ? isSameDay(date, joinDate) : false
      });
    }
    
    // Count entries for each day
    entries.forEach(entry => {
      const entryDate = parseISO(entry.timestamp);
      const dayData = days.find(day => isSameDay(day.date, entryDate));
      if (dayData) {
        dayData.count++;
      }
    });
    
    return days.reverse(); // Show oldest to newest
  }, [entries, user, daysToShow]);
  
  // Group days by month
  const monthGroups = useMemo(() => {
    const groups: { [key: string]: DayData[] } = {};
    
    calendarData.forEach(day => {
      const monthKey = format(day.date, 'MMM');
      if (!groups[monthKey]) {
        groups[monthKey] = [];
      }
      groups[monthKey].push(day);
    });
    
    return groups;
  }, [calendarData]);
  
  // Get color based on entry count
  const getColorClass = (count: number) => {
    if (count === 0) return 'bg-white dark:bg-gray-800 border border-purple-200 dark:border-purple-900';
    if (count === 1) return 'bg-purple-200 dark:bg-purple-900 border border-purple-400 dark:border-purple-700';
    if (count <= 3) return 'bg-purple-300 dark:bg-purple-800 border border-purple-500 dark:border-purple-600';
    if (count <= 5) return 'bg-purple-400 dark:bg-purple-700 border border-purple-600 dark:border-purple-500';
    return 'bg-purple-500 dark:bg-purple-600 border border-purple-700 dark:border-purple-400';
  };
  
  return (
    <div className="p-4 bg-white dark:bg-dark-card rounded-lg shadow-sm dark:shadow-md theme-transition">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
        Entries by date (last {daysToShow} days)
      </h3>
      {user?.metadata.creationTime && (
        <p className="text-xs text-gray-600 dark:text-gray-300 mb-4">
          You joined on {format(new Date(user.metadata.creationTime), 'MM/dd/yy')}
        </p>
      )}
      <div className="flex gap-2 overflow-x-auto">
        {Object.entries(monthGroups).map(([month, days]) => (
          <div key={month} className="flex flex-col gap-1 min-w-[60px]">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">{month}</div>
            <div className="grid grid-cols-7 gap-1">
              {days.map((day, i) => (
                <div key={i} className="relative">
                  <div
                    className={`w-3 h-3 rounded-sm ${getColorClass(day.count)} theme-transition`}
                    title={`${format(day.date, 'MMM d')}: ${day.count} entries`}
                  />
                  {day.isJoinDate && (
                    <div className="absolute -top-1 -right-1 text-purple-500 dark:text-purple-400">
                      <StarIcon className="w-2 h-2" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-4 text-xs text-gray-500 dark:text-gray-400">
        <span>No entries</span>
        <div className="w-3 h-3 rounded-sm bg-white dark:bg-gray-800 border border-purple-200 dark:border-purple-900 theme-transition" />
        <div className="w-3 h-3 rounded-sm bg-purple-200 dark:bg-purple-900 border border-purple-400 dark:border-purple-700 theme-transition" />
        <div className="w-3 h-3 rounded-sm bg-purple-300 dark:bg-purple-800 border border-purple-500 dark:border-purple-600 theme-transition" />
        <div className="w-3 h-3 rounded-sm bg-purple-400 dark:bg-purple-700 border border-purple-600 dark:border-purple-500 theme-transition" />
        <div className="w-3 h-3 rounded-sm bg-purple-500 dark:bg-purple-600 border border-purple-700 dark:border-purple-400 theme-transition" />
        <span>Emotionally Empowered</span>
      </div>
    </div>
  );
} 