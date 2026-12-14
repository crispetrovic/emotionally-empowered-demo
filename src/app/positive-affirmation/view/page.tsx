'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import { format, parseISO, startOfDay, isWithinInterval, endOfDay } from 'date-fns';
import DateRangeFilter from '@/components/charts/DateRangeFilter';
import EmotionFilter from '@/components/filters/EmotionFilter';
import { useEmotions } from '@/context/EmotionsContext';
import { useAuth } from '@/context/AuthContext';
import VibeSetModal from '@/components/VibeSetModal';
import { useRouter } from 'next/navigation';
import logger from '@/utils/logger';
import { ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/solid';

export default function ViewPositiveAffirmationsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { emotions } = useEmotions();
  const { getAuthToken, user } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null,
  });
  const [resetKey, setResetKey] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [selectedVibe, setSelectedVibe] = useState('');
  const [vibeError, setVibeError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const entriesPerPage = 5;
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());

  // Fetch positive affirmation entries from the backend
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const token = await getAuthToken();
        if (!token) throw new Error('No auth token available');
        const res = await fetch('/api/entries?limit=100&action=affirmation', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (!res.ok) throw new Error('Failed to fetch positive affirmations');
        const data = await res.json();
        if (isMounted) {
          setEntries(data.entries || []);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    })();
    return () => { isMounted = false; };
  }, [getAuthToken]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedEmotions, dateRange]);

  const filteredEntries = useMemo(() => {
    if (!entries) return [];
    return entries.filter((entry) => {
      // Only include entries with positive affirmations and affirmation action
      const hasAffirmation = !!entry.positiveAffirmation;
      const isAffirmationAction = entry.action === 'affirmation';
      // Check if there's actual content in either affirmation statement or daily practice
      const hasAffirmationContent = 
        !!entry.positiveAffirmation?.affirmationStatement?.trim() || 
        !!entry.positiveAffirmation?.dailyPractice?.trim();
      if (!hasAffirmation || !isAffirmationAction || !hasAffirmationContent) return false;
      // Filter by selected emotions
      if (selectedEmotions.length > 0) {
        if (!entry.emotion || !selectedEmotions.some(emotion => 
          emotion.toLowerCase() === entry.emotion.toLowerCase())) {
          return false;
        }
      }
      // Filter by date range
      if (dateRange.start && dateRange.end) {
        const entryDate = new Date(entry.timestamp);
        const startOfRange = startOfDay(dateRange.start);
        const endOfRange = endOfDay(dateRange.end);
        if (!isWithinInterval(entryDate, { start: startOfRange, end: endOfRange })) {
          return false;
        }
      }
      return true;
    });
  }, [entries, selectedEmotions, dateRange]);

  // Pagination logic
  const totalPages = Math.ceil(filteredEntries.length / entriesPerPage);
  const startIndex = (currentPage - 1) * entriesPerPage;
  const displayedEntriesForPage = filteredEntries.slice(startIndex, startIndex + entriesPerPage);

  const handleDateChange = (start: Date | null, end: Date | null) => {
    setDateRange({ start, end });
  };

  const handleEmotionChange = (emotions: string[]) => {
    setSelectedEmotions(emotions);
  };

  const handleReset = () => {
    setSelectedEmotions([]);
    setDateRange({ start: null, end: null });
    setResetKey(prev => prev + 1);
  };

  const handleExport = () => {
    if (!filteredEntries.length) return;
    // Generate CSV content
    const headers = ['Date & Time', 'Emotion', 'Affirmation Statement', 'Daily Practice'];
    // Create title based on current filters
    const titleParts = [];
    titleParts.push(selectedEmotions.length > 0
      ? `${selectedEmotions.length === 1 
          ? `Positive Affirmations for ${selectedEmotions[0].toLowerCase()}` 
          : `Positive Affirmations for ${selectedEmotions.length} emotions`}`
      : 'All Positive Affirmations');
    if (dateRange.start || dateRange.end) {
      const dateRangeStr = `from ${dateRange.start ? format(dateRange.start, 'MMM d, yyyy') : 'start'} to ${dateRange.end ? format(dateRange.end, 'MMM d, yyyy') : 'end'}`;
      titleParts.push(dateRangeStr);
    }
    const csvContent = [
      `"${titleParts.join(' ')}"`,
      '',  // Empty row after title
      headers.join(','),
      ...filteredEntries.map(entry => {
        // Safely get and clean affirmation statement and daily practice
        const affirmationStatement = entry.positiveAffirmation?.affirmationStatement?.trim() || '';
        const dailyPractice = entry.positiveAffirmation?.dailyPractice?.trim() || '';
        return [
          `"${format(new Date(entry.timestamp), 'MMM d, yyyy h:mm a')}"`,
          `"${entry.emotion}"`,
          `"${affirmationStatement.replace(/"/g, '""')}"`,
          `"${dailyPractice.replace(/"/g, '""')}"`
        ].join(',');
      })
    ].join('\n');
    // Create filename with filters info
    const emotionStr = selectedEmotions.length > 0
      ? `_${selectedEmotions.length === 1 ? selectedEmotions[0].toLowerCase() : `${selectedEmotions.length}-emotions`}`
      : '_all';
    // Get date range label based on the current filter state
    let dateRangeLabel = 'all-time';
    if (dateRange.start && dateRange.end) {
      const daysDiff = Math.round((dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24));
      if (daysDiff === 6) dateRangeLabel = '7-days';
      else if (daysDiff === 29) dateRangeLabel = '30-days';
      else if (daysDiff === 89) dateRangeLabel = '90-days';
      else dateRangeLabel = `${format(dateRange.start, 'MMM-d-yyyy')}-to-${format(dateRange.end, 'MMM-d-yyyy')}`;
    }
    const filename = `positive-affirmations${emotionStr}_${dateRangeLabel}.csv`;
    // Create and download the file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Get emotion color without any extra logic - uses CSS variables
  const getEmotionStyle = (emotionName: string) => {
    // First try to find emotion with direct match including color
    const emotion = emotions.find(e => e.name.toLowerCase() === emotionName.toLowerCase());
    
    // If we have a color directly, use it
    if (emotion && 'color' in emotion) {
      return {
        '--emotion-color': emotion.color
      } as React.CSSProperties;
    }
    
    // Fallback color mapping for emotions from API that don't have color property
    const colorMap: Record<string, string> = {
      excited: '#228B22', // Green
      joyful: '#eab308',  // Yellow/gold
      proud: '#6B46C1',   // Purple
      inspired: '#9d8ec7', // Light purple
      content: '#2196F3',  // Blue
      calm: '#2196F3',     // Blue
      relaxed: '#2196F3',  // Light blue
      grateful: '#9d8ec7', // Purple
      curious: '#D97706',  // Orange
      surprised: '#D97706', // Orange
      nostalgic: '#5B7EB0', // Blue-ish
      bored: '#9CA3AF',     // Gray
      sad: '#6B7280',       // Gray
      disappointed: '#6B7280', // Gray
      lonely: '#5B7EB0',     // Blue-ish
      tired: '#9CA3AF',      // Gray
      angry: '#800020',      // Dark red
      anxious: '#D97706',    // Orange
      frustrated: '#800020', // Dark red
      stressed: '#D97706',   // Orange
      neutral: '#9CA3AF',    // Gray
      happy: '#eab308',      // Yellow
      afraid: '#1e3a8a',     // Dark blue
      embarrassed: '#CD5C5C' // Red-ish
    };
    
    const colorKey = emotionName.toLowerCase();
    return {
      '--emotion-color': colorMap[colorKey] || '#6B7280' // Default to gray if no mapping
    } as React.CSSProperties;
  };

  const handleSetVibe = async (dailyPractice: string) => {
    if (!user) return;
    setVibeError(null);

    try {
      const token = await user.getIdToken();
      
      const response = await fetch('/api/user/vibe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ vibe: dailyPractice })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update vibe');
      }

      setSelectedVibe(dailyPractice);
      setShowModal(true);
    } catch (error) {
      logger.error('Error updating user vibe:', error instanceof Error ? error : new Error(String(error)));
      setVibeError(error instanceof Error ? error.message : 'Failed to update vibe');
    }
  };

  const handleModalClose = () => {
    setShowModal(false);
    router.push('/home');
  };

  return (
    <Layout title="Positive Affirmations" showBack>
      <Card className="animate-fade-in mb-6">
        <div className="p-6">
          <h2 className="text-2xl font-semibold mb-6 text-gray-900 dark:text-white theme-transition">
            {selectedEmotions.length > 0 
              ? `Positive Affirmations for ${selectedEmotions.length === 1 
                  ? selectedEmotions[0].toLowerCase() 
                  : `${selectedEmotions.length} emotions`}`
              : 'All Positive Affirmations'}
            {dateRange.start || dateRange.end ? (
              <span className="text-lg font-normal text-gray-600 dark:text-gray-400 theme-transition">
                {' '}from {dateRange.start ? format(dateRange.start, 'MMM d, yyyy') : 'start'} to {dateRange.end ? format(dateRange.end, 'MMM d, yyyy') : 'end'}
              </span>
            ) : null}
          </h2>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 theme-transition">Filter by Emotion</h3>
              <EmotionFilter
                selectedEmotions={selectedEmotions}
                onEmotionsChange={handleEmotionChange}
              />
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 theme-transition">Filter by Date Range</h3>
              <DateRangeFilter 
                onDateChange={handleDateChange}
                startDate={dateRange.start}
                endDate={dateRange.end}
                onReset={handleReset}
                resetKey={resetKey}
              />
            </div>

            <div className="flex justify-between">
              <button
                onClick={handleReset}
                className="px-4 py-2 text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors theme-transition"
              >
                Reset Filters
              </button>
              <button
                onClick={handleExport}
                className="px-4 py-2 text-sm rounded-full border border-purple-100 dark:border-purple-800 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors theme-transition"
              >
                Export to CSV
              </button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="animate-fade-in">
        <div className="p-6">
          {loading ? (
            <p className="text-gray-500 dark:text-gray-400 text-center py-8 theme-transition">
              Loading...
            </p>
          ) : error ? (
            <p className="text-red-500 dark:text-red-400 text-center py-8 theme-transition">
              Error: {error}
            </p>
          ) : filteredEntries.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 text-center py-8 theme-transition">
              No positive affirmations found with the current filters
            </p>
          ) : (
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-6 theme-transition">
                {selectedEmotions.length > 0 
                  ? `${selectedEmotions.length === 1 
                      ? `Positive Affirmations for ${selectedEmotions[0].toLowerCase()}` 
                      : `Positive Affirmations for ${selectedEmotions.length} emotions`}`
                  : 'All Positive Affirmations'}
                {dateRange.start || dateRange.end ? (
                  <span className="text-base font-normal text-gray-600 dark:text-gray-400 theme-transition">
                    {' '}from {dateRange.start ? format(dateRange.start, 'MMM d, yyyy') : 'start'} to {dateRange.end ? format(dateRange.end, 'MMM d, yyyy') : 'end'}
                  </span>
                ) : null}
              </h3>
              <div className="space-y-4">
                {displayedEntriesForPage.map((entry) => {
                  const isExpanded = expandedCards.has(entry.id);
                  const toggleExpand = () => {
                    setExpandedCards(prev => {
                      const newSet = new Set(prev);
                      if (newSet.has(entry.id)) {
                        newSet.delete(entry.id);
                      } else {
                        newSet.add(entry.id);
                      }
                      return newSet;
                    });
                  };
                  // Prepare rows: summary first, then details if expanded
                  const rows = [];
                  const hasAffirmation = !!entry.positiveAffirmation?.affirmationStatement;
                  const summaryLabel = hasAffirmation ? 'Affirmation Statement' : 'Summary';
                  const summaryValue = hasAffirmation ? entry.positiveAffirmation.affirmationStatement : entry.positiveAffirmation?.dailyPractice || 'No summary available.';
                  rows.push({ label: summaryLabel, value: summaryValue });
                  if (isExpanded) {
                    // Only add 'Affirmation Statement' detail row if summary is not already 'Affirmation Statement'
                    if (entry.positiveAffirmation?.affirmationStatement && summaryLabel !== 'Affirmation Statement') rows.push({ label: 'Affirmation Statement', value: entry.positiveAffirmation.affirmationStatement });
                    if (entry.positiveAffirmation?.dailyPractice) rows.push({ label: 'Daily Practice', value: entry.positiveAffirmation.dailyPractice });
                  }
                  return (
                    <div key={entry.id} className="bg-white dark:bg-dark-card rounded-lg border border-purple-200 dark:border-purple-800 shadow-sm dark:shadow-md hover:shadow-md transition-all duration-200 theme-transition">
                      <div className="flex items-center gap-3 p-4 border-b border-purple-50 dark:border-purple-900/30 bg-purple-50/50 dark:bg-purple-900/10 theme-transition">
                        <span className="px-4 py-1.5 rounded-full text-sm font-medium capitalize min-w-[100px] text-center shadow-sm emotion-tag" style={getEmotionStyle(entry.emotion)}>{entry.emotion}</span>
                        <span className="text-sm text-purple-700 dark:text-purple-400 theme-transition">{format(new Date(entry.timestamp), 'MMM d, yyyy h:mm a')}</span>
                        <button aria-label={isExpanded ? 'Collapse details' : 'Expand details'} onClick={toggleExpand} className="ml-auto p-2 rounded hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors">{isExpanded ? (<ChevronDownIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />) : (<ChevronRightIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />)}</button>
                      </div>
                      <div className="p-4">
                        <dl className="divide-y divide-purple-50 dark:divide-purple-900/30">
                          {rows.map((row) => (
                            row.label === 'Affirmation Statement' ? (
                              <div key={row.label} className="flex flex-col md:flex-row md:items-center py-3 md:pl-2 even:bg-purple-50 even:dark:bg-purple-900/30 rounded-md">
                                <dt className="w-48 font-semibold text-gray-900 dark:text-white theme-transition">{row.label}</dt>
                                <dd className="flex-1 text-gray-800 dark:text-gray-200 whitespace-pre-wrap theme-transition mt-1 md:mt-0 md:ml-4">
                                  <div className="flex flex-col md:flex-row md:justify-between md:items-center w-full">
                                    <span>{row.value}</span>
                                    {entry.positiveAffirmation?.dailyPractice && (
                                      <button 
                                        onClick={() => handleSetVibe(entry.positiveAffirmation.dailyPractice)}
                                        className="mt-2 md:mt-0 md:ml-4 text-xs px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 hover:bg-purple-200 dark:hover:bg-purple-800/50 rounded-full transition-colors theme-transition self-start md:self-auto"
                                      >
                                        Set as Vibe
                                      </button>
                                    )}
                                  </div>
                                </dd>
                              </div>
                            ) : (
                              <div key={row.label} className="flex flex-col md:flex-row md:items-center py-3 md:pl-2 even:bg-purple-50 even:dark:bg-purple-900/30 rounded-md">
                                <dt className="w-48 font-semibold text-gray-900 dark:text-white theme-transition">{row.label}</dt>
                                <dd className="flex-1 text-gray-800 dark:text-gray-200 whitespace-pre-wrap theme-transition mt-1 md:mt-0 md:ml-4">{row.value}</dd>
                              </div>
                            )
                          ))}
                        </dl>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex justify-center mt-8 gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="flex items-center px-4">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      <VibeSetModal
        isOpen={showModal}
        onClose={handleModalClose}
        vibe={selectedVibe}
      />
    </Layout>
  );
} 