'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import { format, parseISO, startOfDay, isWithinInterval, subDays } from 'date-fns';
import DateRangeFilter from '@/components/charts/DateRangeFilter';
import EmotionFilter from '@/components/filters/EmotionFilter';
import { useEmotions } from '@/context/EmotionsContext';
import { useAuth } from '@/context/AuthContext';
import { ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/solid';

export default function ViewEmpowermentPlansPage() {
  // Debug logging to confirm component mounting
  if (process.env.NODE_ENV === 'test') {
    // eslint-disable-next-line no-console
    console.log('[DEBUG] ViewEmpowermentPlansPage MOUNTED');
  }
  // Debug logging for props and context
  if (process.env.NODE_ENV === 'test') {
    // eslint-disable-next-line no-console
    console.log('[DEBUG] ViewEmpowermentPlansPage props:', {});
    // eslint-disable-next-line no-console
    console.log('[DEBUG] ViewEmpowermentPlansPage context:', {});
  }
  // eslint-disable-next-line no-console
  console.log('[COMPONENT DEBUG] RENDER START');
  const searchParams = useSearchParams();
  const { emotions } = useEmotions();
  const { getAuthToken } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filteredEntries, setFilteredEntries] = useState<any[]>([]);
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>(() => {
    const emotion = searchParams?.get('emotion');
    return emotion ? [emotion] : [];
  });
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const entriesPerPage = 5;
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());

  // Fetch empowerment plan entries from the backend
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        // eslint-disable-next-line no-console
        console.log('[COMPONENT DEBUG] useEffect: start fetch');
        const token = await getAuthToken();
        // eslint-disable-next-line no-console
        console.log('[COMPONENT DEBUG] useEffect: got token', token);
        if (!token) throw new Error('No auth token available');
        const res = await fetch('/api/entries?limit=100&action=empowerment', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        // eslint-disable-next-line no-console
        console.log('[COMPONENT DEBUG] useEffect: fetch response', res);
        if (!res.ok) throw new Error('Failed to fetch empowerment plans');
        const data = await res.json();
        // eslint-disable-next-line no-console
        console.log('[COMPONENT DEBUG] useEffect: data', data);
        if (isMounted) {
          setEntries(data.entries || []);
          // eslint-disable-next-line no-console
          console.log('[COMPONENT DEBUG] useEffect: setEntries called', data.entries);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message);
          // eslint-disable-next-line no-console
          console.log('[COMPONENT DEBUG] useEffect: setError called', err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
          // eslint-disable-next-line no-console
          console.log('[COMPONENT DEBUG] useEffect: setLoading(false) called');
        }
      }
    })();
    return () => { isMounted = false; };
  }, [getAuthToken]);

  // Add effect to log state changes
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log('[COMPONENT DEBUG] STATE CHANGE', { loading, entries, error });
  }, [loading, entries, error]);

  useEffect(() => {
    let filtered = entries;
    // Only include actual empowerment plans with content
    filtered = filtered.filter(entry =>
      (entry.empowermentPlan?.goal && entry.empowermentPlan.goal.trim() !== '') ||
      (entry.empowermentPlan?.actionSteps &&
        (typeof entry.empowermentPlan.actionSteps === 'string'
          ? entry.empowermentPlan.actionSteps.trim() !== ''
          : Array.isArray(entry.empowermentPlan.actionSteps) && entry.empowermentPlan.actionSteps.length > 0)
      )
    );
    // Apply emotion filter
    if (selectedEmotions.length > 0) {
      filtered = filtered.filter(entry =>
        selectedEmotions.some(emotion =>
          emotion.toLowerCase() === entry.emotion.toLowerCase()
        )
      );
    }
    // Apply date filter
    if (startDate || endDate) {
      filtered = filtered.filter(entry => {
        const entryDate = parseISO(entry.empowermentPlan?.completedAt || entry.timestamp);
        const start = startDate ? startOfDay(startDate) : new Date(0);
        const end = endDate ? new Date(endDate.setHours(23, 59, 59, 999)) : new Date(8640000000000000);
        return isWithinInterval(entryDate, { start, end });
      });
    }
    setFilteredEntries(filtered);
    setCurrentPage(1); // Reset to first page when filters change
    // eslint-disable-next-line no-console
    console.log('[COMPONENT DEBUG] setFilteredEntries', filtered);
  }, [entries, selectedEmotions, startDate, endDate]);

  // Pagination logic
  const totalPages = Math.ceil(filteredEntries.length / entriesPerPage);
  const startIndex = (currentPage - 1) * entriesPerPage;
  const displayedEntriesForPage = filteredEntries.slice(startIndex, startIndex + entriesPerPage);
  // eslint-disable-next-line no-console
  console.log('[COMPONENT DEBUG] displayedEntriesForPage', displayedEntriesForPage);

  const handleDateChange = (start: Date | null, end: Date | null) => {
    setStartDate(start);
    setEndDate(end);
  };

  const handleReset = () => {
    setSelectedEmotions([]);
    setStartDate(null);
    setEndDate(null);
    setResetKey(prev => prev + 1);
  };

  const handleExport = () => {
    // Generate CSV content
    const headers = ['Date & Time', 'Emotion', 'Goal', 'Action Steps'];
    
    // Create title based on current filters
    const titleParts = [];
    titleParts.push(selectedEmotions.length > 0
      ? `${selectedEmotions.length === 1 
          ? `Empowerment Plans for ${selectedEmotions[0].toLowerCase()}` 
          : `Empowerment Plans for ${selectedEmotions.length} emotions`}`
      : 'All Empowerment Plans');

    if (startDate || endDate) {
      const dateRangeStr = `from ${startDate ? format(startDate, 'MMM d, yyyy') : 'start'} to ${endDate ? format(endDate, 'MMM d, yyyy') : 'end'}`;
      titleParts.push(dateRangeStr);
    }

    // Note: We don't need to filter entries here because filteredEntries already 
    // contains only entries with actual content (non-empty goal or action steps)
    const csvContent = [
      `"${titleParts.join(' ')}"`,
      '',  // Empty row after title
      headers.join(','),
      ...filteredEntries.map(entry => {
        const goal = entry.empowermentPlan?.goal || '';
        
        // Handle actionSteps as either string or array
        let actionSteps = '';
        if (entry.empowermentPlan?.actionSteps) {
          if (typeof entry.empowermentPlan.actionSteps === 'string') {
            actionSteps = entry.empowermentPlan.actionSteps;
          } else if (Array.isArray(entry.empowermentPlan.actionSteps)) {
            actionSteps = entry.empowermentPlan.actionSteps.join(', ');
          }
        }
        
        return [
          `"${format(new Date(entry.empowermentPlan?.completedAt || entry.timestamp), 'MMM d, yyyy h:mm a')}"`,
          `"${entry.emotion}"`,
          `"${goal.replace(/"/g, '""')}"`,
          `"${actionSteps.replace(/"/g, '""')}"`
        ].join(',');
      })
    ].join('\n');

    // Create filename with filters info
    const emotionStr = selectedEmotions.length > 0
      ? `_${selectedEmotions.length === 1 ? selectedEmotions[0].toLowerCase() : `${selectedEmotions.length}-emotions`}`
      : '_all';

    // Get date range label based on the current filter state
    let dateRangeLabel = 'all-time';
    if (startDate && endDate) {
      const daysDiff = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      if (daysDiff === 6) dateRangeLabel = '7-days';
      else if (daysDiff === 29) dateRangeLabel = '30-days';
      else if (daysDiff === 89) dateRangeLabel = '90-days';
      else dateRangeLabel = `${format(startDate, 'MMM-d-yyyy')}-to-${format(endDate, 'MMM-d-yyyy')}`;
    }

    const filename = `empowerment-plans${emotionStr}_${dateRangeLabel}.csv`;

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

  return (
    <Layout title="Empowerment Plans" showBack>
      <Card className="animate-fade-in mb-6">
        <div className="p-6">
          <h2 className="text-2xl font-semibold mb-6 text-gray-900 dark:text-white theme-transition">
            Empowerment Plans
          </h2>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 theme-transition">Filter by Emotion</h3>
              <EmotionFilter
                selectedEmotions={selectedEmotions}
                onEmotionsChange={setSelectedEmotions}
              />
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 theme-transition">Filter by Date Range</h3>
              <DateRangeFilter 
                onDateChange={handleDateChange}
                startDate={startDate}
                endDate={endDate}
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
          ) : displayedEntriesForPage.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 text-center py-8 theme-transition">
              No empowerment plans found with the current filters
            </p>
          ) : (
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-6 theme-transition">
                {selectedEmotions.length > 0 
                  ? `${selectedEmotions.length === 1 
                      ? `Empowerment Plans for ${selectedEmotions[0].toLowerCase()}` 
                      : `Empowerment Plans for ${selectedEmotions.length} emotions`}`
                  : 'All Empowerment Plans'}
                {startDate || endDate ? (
                  <span className="text-base font-normal text-gray-600 dark:text-gray-400 theme-transition">
                    {' '}from {startDate ? format(startDate, 'MMM d, yyyy') : 'start'} to {endDate ? format(endDate, 'MMM d, yyyy') : 'end'}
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
                  const hasGoal = !!entry.empowermentPlan?.goal;
                  const summaryLabel = hasGoal ? 'Goal' : 'Summary';
                  const summaryValue = hasGoal ? entry.empowermentPlan.goal : (Array.isArray(entry.empowermentPlan?.actionSteps) ? entry.empowermentPlan.actionSteps[0] : entry.empowermentPlan?.actionSteps) || 'No summary available.';
                  rows.push({ label: summaryLabel, value: summaryValue });
                  if (isExpanded) {
                    // Only add 'Goal' detail row if summary is not already 'Goal'
                    if (entry.empowermentPlan?.goal && summaryLabel !== 'Goal') rows.push({ label: 'Goal', value: entry.empowermentPlan.goal });
                    if (entry.empowermentPlan?.actionSteps) {
                      if (Array.isArray(entry.empowermentPlan.actionSteps)) {
                        entry.empowermentPlan.actionSteps.forEach((step: string, idx: number) => rows.push({ label: `Action Step ${idx + 1}`, value: step }));
                      } else {
                        rows.push({ label: 'Action Steps', value: entry.empowermentPlan.actionSteps });
                      }
                    }
                  }
                  return (
                    <div key={entry.id} className="bg-white dark:bg-dark-card rounded-lg border border-purple-200 dark:border-purple-800 shadow-sm dark:shadow-md hover:shadow-md transition-all duration-200 theme-transition">
                      <div className="flex items-center gap-3 p-4 border-b border-purple-50 dark:border-purple-900/30 bg-purple-50/50 dark:bg-purple-900/10 theme-transition">
                        <span className="px-4 py-1.5 rounded-full text-sm font-medium capitalize min-w-[100px] text-center shadow-sm emotion-tag" style={getEmotionStyle(entry.emotion)}>{entry.emotion}</span>
                        <span className="text-sm text-purple-700 dark:text-purple-400 theme-transition">{format(new Date(entry.empowermentPlan?.completedAt || entry.timestamp), 'MMM d, yyyy h:mm a')}</span>
                        <button aria-label={isExpanded ? 'Collapse details' : 'Expand details'} onClick={toggleExpand} className="ml-auto p-2 rounded hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors">{isExpanded ? (<ChevronDownIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />) : (<ChevronRightIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />)}</button>
                      </div>
                      <div className="p-4">
                        <dl className="divide-y divide-purple-50 dark:divide-purple-900/30">
                          {rows.map((row) => (
                            <div key={row.label} className="flex flex-col md:flex-row md:items-center py-3 md:pl-2 even:bg-purple-50 even:dark:bg-purple-900/30 rounded-md">
                              <dt className="w-48 font-semibold text-gray-900 dark:text-white theme-transition">{row.label}</dt>
                              <dd className="flex-1 text-gray-800 dark:text-gray-200 whitespace-pre-wrap theme-transition mt-1 md:mt-0 md:ml-4">{row.value}</dd>
                            </div>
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
    </Layout>
  );
} 