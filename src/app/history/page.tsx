'use client';

import React, { Suspense } from 'react';
import { useState, useEffect, useMemo } from 'react';
import { useEntries } from '@/context/EntriesContext';
import { useAuth } from '@/context/AuthContext';
import { useEmotions } from '@/hooks/useEmotions';
import { format, parseISO, startOfDay, endOfDay, isWithinInterval } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { getDateInTimezone } from '@/lib/date-utils';
import Layout from '@/components/layout/Layout';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import Button from '@/components/ui/Button';
import LinkButton from '@/components/ui/LinkButton';
import SignInPrompt from '@/components/auth/SignInPrompt';
import LoadingHeart from '@/components/ui/LoadingHeart';
import { HeartIcon } from '@/components/ui/HeartIcon';
import { sanitizeInput } from '@/utils/validation';
import { Entry } from '@/types/entry';
import DateRangeFilter from '@/components/charts/DateRangeFilter';
import EntryCard from './EntryCard';
import EntryDetailsModal from './EntryDetailsModal';
import EntryCardMobile from './EntryCardMobile';

// Add DateRangeFilterProps interface
interface DateRangeFilterProps {
  onDateChange: (start: Date | null, end: Date | null) => void;
  startDate: Date | null;
  endDate: Date | null;
  onReset: () => void;
}

// Add action display mapping at the top of the file
const ACTION_DISPLAY = {
  'log': 'Log Entry',
  'empowerment': 'Empowerment Plan',
  'view-empowerment': 'View Empowerment Plans',
  'log-viewing-empowerment': 'View Empowerment Plans',
  'affirmation': 'Positive Affirmation',
  'view-affirmation': 'View Affirmations',
  'log-viewing-affirmation': 'View Positive Affirmations',
  'root-cause': 'Root Cause Analysis',
  'view-root-cause': 'View Root Cause Analyses',
  'log-viewing-root-cause': 'View Root Cause Analyses'
} as const;

type ActionType = keyof typeof ACTION_DISPLAY;

// Add helper function at the top with other utility functions
const capitalizeWords = (str: string) => {
  if (!str) return '';
  return str.toLowerCase().split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export default function HistoryPage() {
  const { entries, loading: entriesLoading, error: entriesError, searchEntries, filterEntries, toggleFavorite, pagination, setPage, loadAllEntries } = useEntries();
  const { user, loading: authLoading } = useAuth();
  const { emotions, loading: emotionsLoading, error: emotionsError } = useEmotions();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'favorites'>('all');
  const [filteredEntries, setFilteredEntries] = useState<Entry[]>([]);
  const [userTimezone, setUserTimezone] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set());
  const [resetKey, setResetKey] = useState(0);
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);
  const [isLocalFiltering, setIsLocalFiltering] = useState(false);

  // Reset to first page when filters change
  useEffect(() => {
    if (searchQuery || activeTab === 'favorites' || startDate || endDate) {
      setIsLocalFiltering(true);
    } else {
      setIsLocalFiltering(false);
      setPage(1);
    }
    
    // Reset expanded dates when filters change
    setExpandedDates(new Set());
  }, [searchQuery, activeTab, startDate, endDate]);

  useEffect(() => {
    const fetchUserTimezone = async () => {
      try {
        const response = await fetch('/api/user/timezone');
        if (!response.ok) {
          throw new Error('Failed to fetch timezone');
        }
        const data = await response.json();
        if (data.timezone) {
          setUserTimezone(data.timezone);
        } else {
          const storedTimezone = localStorage.getItem('userTimezone');
          if (storedTimezone) {
            setUserTimezone(storedTimezone);
          } else {
            const systemTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            setUserTimezone(systemTimezone);
          }
        }
      } catch (error) {
        const storedTimezone = localStorage.getItem('userTimezone');
        if (storedTimezone) {
          setUserTimezone(storedTimezone);
        } else {
          const systemTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
          setUserTimezone(systemTimezone);
        }
      }
    };

    fetchUserTimezone();
  }, []);

  // When using filters, we need all entries for client-side filtering
  useEffect(() => {
    if (searchQuery || activeTab === 'favorites' || startDate || endDate) {
      loadAllEntries();
    }
  }, [searchQuery, activeTab, startDate, endDate, loadAllEntries]);

  useEffect(() => {
    let filtered = [];
    
    if (activeTab === 'favorites') {
      filtered = filterEntries(activeTab) || [];
    } else if (searchQuery) {
      filtered = searchEntries(searchQuery) || [];
    } else if (!isLocalFiltering) {
      // When no filtering, use the paginated entries from the server
      filtered = entries;
    } else {
      // When using date filters, use the full set for filtering
      filtered = filterEntries('all') || [];
    }
    
    if (startDate || endDate) {
      filtered = filtered.filter(entry => {
        const entryDate = parseISO(entry.timestamp);
        const start = startDate ? startOfDay(startDate) : new Date(0);
        const end = endDate ? endOfDay(endDate) : new Date(8640000000000000);
        return isWithinInterval(entryDate, { start, end });
      });
    }
    
    setFilteredEntries(filtered);
  }, [entries, activeTab, searchQuery, startDate, endDate, filterEntries, searchEntries, isLocalFiltering]);

  // Group entries by date
  const displayedEntries = React.useMemo<[string, Entry[]][]>(() => {
    const groupedEntries = filteredEntries.reduce((acc, entry: Entry) => {
      const date = getDateInTimezone(entry.timestamp, userTimezone);
      if (!acc[date]) {
        acc[date] = [];
      }
      acc[date].push(entry);
      return acc;
    }, {} as Record<string, Entry[]>);

    return Object.entries(groupedEntries)
      .sort(([dateA], [dateB]) => new Date(dateB).getTime() - new Date(dateA).getTime());
  }, [filteredEntries, userTimezone]);

  const handleFavoriteClick = async (entryId: string) => {
    await toggleFavorite(entryId);
    // If the selected entry is the one being toggled, update its isFavorite state locally
    setSelectedEntry(prev => {
      if (prev && prev.id === entryId) {
        return { ...prev, isFavorite: !prev.isFavorite };
      }
      return prev;
    });
  };

  const handleDateChange = (start: Date | null, end: Date | null) => {
    setStartDate(start);
    setEndDate(end);
  };

  const handleReset = () => {
    setStartDate(null);
    setEndDate(null);
    setSearchQuery('');
    setActiveTab('all');
    setIsLocalFiltering(false);
    setResetKey(prev => prev + 1);
  };

  const handleExport = () => {
    // Ensure we have all entries for exporting
    loadAllEntries();
    
    // Generate CSV content
    const headers = ['Date & Time', 'Emotion', 'Location', 'Description', 'Action'];
    const csvContent = [
      headers.join(','),
      ...filteredEntries.map(entry => {
        const timestamp = userTimezone
          ? formatInTimeZone(parseISO(entry.timestamp), userTimezone, 'MMM d, yyyy h:mm a')
          : format(parseISO(entry.timestamp), 'MMM d, yyyy h:mm a');
        
        return [
          `"${timestamp}"`,
          `"${entry.emotion}"`,
          `"${entry.location}"`,
          `"${entry.description.replace(/"/g, '""')}"`,
          `"${entry.action}"`
        ].join(',');
      })
    ].join('\n');

    // Create filename with date range
    let dateRangeStr = '';
    if (startDate || endDate) {
      const start = startDate ? format(startDate, 'yyyy-MM-dd') : 'start';
      const end = endDate ? format(endDate, 'yyyy-MM-dd') : 'end';
      dateRangeStr = `_${start}_to_${end}`;
    }
    const filename = `emotional_entries${dateRangeStr}.csv`;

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

  const toggleDateGroup = (date: string) => {
    setExpandedDates(prev => {
      const newSet = new Set(prev);
      if (newSet.has(date)) {
        newSet.delete(date);
      } else {
        newSet.add(date);
      }
      return newSet;
    });
  };

  // Calculate pagination - use the server pagination values when not filtering locally
  const totalPages = isLocalFiltering 
    ? Math.ceil(displayedEntries.length / 10) 
    : pagination.totalPages;
  
  // Only paginate the grouped entries when filtering locally
  const displayedEntriesForPage = isLocalFiltering
    ? displayedEntries.slice((pagination.page - 1) * 10, pagination.page * 10)
    : displayedEntries;

  // Show loading state while data is being fetched
  if (authLoading || entriesLoading || emotionsLoading) {
    return (
      <Layout title="History">
        <div data-testid="loading-indicator">
          <LoadingHeart />
        </div>
      </Layout>
    );
  }

  // Show error state if any error occurs
  if (entriesError || emotionsError) {
    return (
      <Layout title="History">
        <div className="flex items-center justify-center min-h-screen">
          <p data-testid="error-message" className="text-lg text-red-600 dark:text-red-400">Error: {entriesError || emotionsError}</p>
        </div>
      </Layout>
    );
  }

  // Only show sign in prompt after we're sure there's no user
  if (!user) {
    return (
      <Layout title="History">
        <SignInPrompt />
      </Layout>
    );
  }

  // If there are no entries at all in the database, show a different message
  if (!entriesLoading && pagination.total === 0) {
    return (
      <Layout title="History">
        <div className="p-4" data-testid="empty-state">
          <div className="text-center py-8">
            <p className="text-xl font-semibold mb-2">No entries yet.</p>
            <p className="text-gray-600">Start tracking your emotions to see your history.</p>
          </div>
        </div>
      </Layout>
    );
  }

  // If we reach this point but have no entries to display, show a message
  if (displayedEntriesForPage.length === 0) {
    return (
      <Layout title="History">
        <div className="bg-white dark:bg-dark-card rounded-lg shadow dark:shadow-md p-6 text-center py-8 theme-transition">
          <p className="text-gray-600 dark:text-gray-300">No entries match your filter criteria.</p>
          <p className="text-gray-600 dark:text-gray-300 mt-2">Try adjusting your filters or adding new entries.</p>
          <div className="mt-6 flex justify-center space-x-4">
            <button
              onClick={handleReset}
              className="px-4 py-2 text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/40 rounded-full theme-transition"
            >
              Reset Filters
            </button>
            <LinkButton href="/make-entry">Make an Entry</LinkButton>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="History">
      <div className="p-4">
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="flex-1 sm:flex-none">
            <input
              data-testid="search-entries-input"
              type="text"
              placeholder="Search entries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(sanitizeInput.searchQuery(e.target.value))}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setActiveTab('all')}
              variant={activeTab === 'all' ? 'primary' : 'secondary'}
              data-testid="all-entries-tab"
            >
              All
            </Button>
            <Button
              onClick={() => setActiveTab('favorites')}
              variant={activeTab === 'favorites' ? 'primary' : 'secondary'}
              data-testid="favorites-tab"
            >
              Favorites
            </Button>
            <Button onClick={handleExport} variant="secondary" data-testid="export-button">
              Export
            </Button>
          </div>
        </div>

        <DateRangeFilter
          key={resetKey}
          onDateChange={handleDateChange}
          startDate={startDate}
          endDate={endDate}
          onReset={handleReset}
          resetButtonText="Reset Filters"
        />

        {/* Show no matches message when filtered entries are empty */}
        {displayedEntriesForPage.length === 0 && (
          <div className="text-center py-8" data-testid="no-matches-state">
            <p className="text-xl font-semibold mb-2">No entries match your filter criteria.</p>
            <p className="text-gray-600">Try adjusting your filters or adding new entries.</p>
          </div>
        )}

        {/* Desktop View */}
        <div className="hidden md:block">
          {displayedEntriesForPage.map(([date, entries]) => (
            <div
              key={date}
              data-testid={`desktop-date-group-${date}`}
              className="mb-4"
            >
              <button
                onClick={() => toggleDateGroup(date)}
                className="w-full flex items-center justify-between p-4 bg-white dark:bg-dark-card rounded-lg shadow-sm hover:shadow-md transition-shadow theme-transition"
                data-testid={`date-text-${date}`}
              >
                <div className="flex items-center">
                  <span className="text-lg font-semibold mr-2">
                    {format(parseISO(date), 'MMM d, yyyy')}
                  </span>
                  <span className="text-gray-500 text-sm">
                    ({entries.length} {entries.length === 1 ? 'entry' : 'entries'})
                  </span>
                </div>
                <svg
                  className={`w-5 h-5 transform transition-transform ${
                    expandedDates.has(date) ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {expandedDates.has(date) && (
                <div className="mt-2 space-y-2">
                  {entries.map((entry) => (
                    <EntryCard
                      key={entry.id}
                      entry={entry as any}
                      onFavoriteToggle={handleFavoriteClick}
                      onClick={() => setSelectedEntry(entry as any)}
                      userTimezone={userTimezone}
                      emotions={emotions.map(e => ({
                        name: e.name,
                        displayName: e.displayName || e.name,
                        color: e.color || '#6B7280',
                      }))}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Mobile View */}
        <div className="md:hidden space-y-4">
          {displayedEntriesForPage.map(([date, entries]) => (
            <div key={date} className="space-y-2">
              <button
                onClick={() => toggleDateGroup(date)}
                className="w-full sticky top-0 bg-[#f3defc] dark:bg-dark-bg z-10 py-3 px-4 flex items-center justify-between theme-transition"
              >
                <div className="flex items-center">
                  <h2 className="text-lg font-semibold mr-2">
                    {format(parseISO(date), 'MMM d, yyyy')}
                  </h2>
                  <span className="text-gray-500 text-sm">
                    ({entries.length} {entries.length === 1 ? 'entry' : 'entries'})
                  </span>
                </div>
                <svg
                  className={`w-5 h-5 transform transition-transform ${
                    expandedDates.has(date) ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              {expandedDates.has(date) && (
                <div className="space-y-2">
                  {entries.map((entry) => (
                    <EntryCardMobile
                      key={entry.id}
                      entry={entry}
                      onFavoriteToggle={handleFavoriteClick}
                      onViewDetails={(e) => setSelectedEntry(e as any)}
                      userTimezone={userTimezone}
                      emotions={emotions.map(e => ({
                        name: e.name,
                        displayName: e.displayName || e.name,
                        color: e.color || '#6B7280',
                      }))}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center mt-8 gap-2">
            <Button
              onClick={() => setPage(pagination.page - 1)}
              disabled={pagination.page === 1}
              variant="secondary"
            >
              Previous
            </Button>
            <span className="flex items-center px-4">
              Page {pagination.page} of {totalPages}
            </span>
            <Button
              onClick={() => setPage(pagination.page + 1)}
              disabled={pagination.page === totalPages}
              variant="secondary"
            >
              Next
            </Button>
          </div>
        )}

        {selectedEntry && (
          <EntryDetailsModal
            entry={selectedEntry}
            onClose={() => setSelectedEntry(null)}
            userTimezone={userTimezone}
            isOpen={selectedEntry !== null}
            onFavoriteToggle={handleFavoriteClick}
            emotions={emotions.map(e => ({
              name: e.name,
              displayName: e.displayName || e.name,
              color: e.color || '#6B7280',
            }))}
          />
        )}
      </div>
    </Layout>
  );
} 