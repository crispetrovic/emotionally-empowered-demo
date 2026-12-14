'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Entry } from '@/types/entry';

interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface EntriesContextType {
  entries: Entry[];
  allEntries: Entry[];
  loading: boolean;
  error: string | null;
  pagination: PaginationInfo;
  addEntry: (entry: Omit<Entry, 'id' | 'userId' | 'timestamp' | 'isFavorite' | 'date'>) => Promise<Entry>;
  toggleFavorite: (entryId: string) => Promise<void>;
  getEntry: (entryId: string) => Entry | undefined;
  searchEntries: (query: string) => Entry[];
  filterEntries: (filter: 'all' | 'favorites') => Entry[];
  refreshEntries: () => Promise<void>;
  loadNextPage: () => Promise<void>;
  loadPreviousPage: () => Promise<void>;
  setPage: (page: number) => Promise<void>;
  loadAllEntries: () => Promise<void>;
  fetchChartEntries: () => Promise<Entry[]>;
}

const EntriesContext = createContext<EntriesContextType | undefined>(undefined);

export function useEntries() {
  const context = useContext(EntriesContext);
  if (!context) {
    throw new Error('useEntries must be used within an EntriesProvider');
  }
  return context;
}

export function EntriesProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [allEntries, setAllEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationInfo>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0
  });
  const [hasLoadedAllEntries, setHasLoadedAllEntries] = useState(false);
  const { user } = useAuth();

  const fetchEntries = async (page = pagination.page, limit = pagination.limit) => {
    if (!user) {
      setEntries([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      // Get the current user's ID token
      const token = await user.getIdToken();
      // Determine if this is part of the initial auth flow
      const isLikelyAuthFlow = typeof window !== 'undefined' && (
        performance.now() < 5000 || 
        window.location.pathname === '/home'
      );
      const response = await fetch(`/api/entries?page=${page}&limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          ...(isLikelyAuthFlow ? { 'x-auth-flow': 'true' } : {})
        }
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch entries: ${response.status}`);
      }
      const data = await response.json();
      setEntries(data.entries);
      setPagination(data.pagination);
      setError(null);
    } catch (err) {
      console.error('Error fetching entries:', err);
      setError('Failed to fetch entries');
    } finally {
      setLoading(false);
    }
  };

  // Function to load all entries (for charts and exports)
  const loadAllEntries = async () => {
    if (!user || hasLoadedAllEntries) {
      return;
    }
    try {
      setLoading(true);
      const token = await user.getIdToken();
      const response = await fetch('/api/entries?limit=1000', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch all entries: ${response.status}`);
      }
      const data = await response.json();
      setAllEntries(data.entries);
      setHasLoadedAllEntries(true);
    } catch (err) {
      console.error('Error fetching all entries:', err);
    } finally {
      setLoading(false);
    }
  };

  // Add chart-specific fetch function
  const fetchChartEntries = async (): Promise<Entry[]> => {
    if (!user) {
      return [];
    }
    try {
      setLoading(true);
      const cachedData = localStorage.getItem('chart_data');
      const cachedMetadata = localStorage.getItem('chart_metadata');
      let needsFreshData = true;
      let incrementalOnly = false;
      let chartEntries: Entry[] = [];
      if (cachedData && cachedMetadata) {
        const metadata = JSON.parse(cachedMetadata);
        const today = new Date().toISOString().split('T')[0];
        if (metadata.date === today && localStorage.getItem('chart_needs_refresh') !== 'true') {
          chartEntries = JSON.parse(cachedData);
          setLoading(false);
          return chartEntries;
        }
        if (metadata.lastEntryTimestamp) {
          incrementalOnly = true;
        }
      }
      const token = await user.getIdToken();
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
      const ninetyDaysAgoStr = ninetyDaysAgo.toISOString();
      let queryParams = `view=chart&since=${ninetyDaysAgoStr}`;
      if (incrementalOnly) {
        const metadata = JSON.parse(localStorage.getItem('chart_metadata') || '{}');
        queryParams = `view=chart&after=${metadata.lastEntryTimestamp}`;
      }
      const response = await fetch(`/api/entries?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch chart data: ${response.status}`);
      }
      const newData = await response.json();
      if (incrementalOnly && cachedData) {
        const existingData = JSON.parse(cachedData);
        const combinedData = [...newData, ...existingData]
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        chartEntries = combinedData.filter(entry => {
          const entryDate = new Date(entry.timestamp);
          return entryDate >= ninetyDaysAgo;
        });
      } 
      else {
        chartEntries = newData;
      }
      if (chartEntries.length > 0) {
        const metadata = {
          date: new Date().toISOString().split('T')[0],
          lastEntryTimestamp: chartEntries[0].timestamp
        };
        localStorage.setItem('chart_data', JSON.stringify(chartEntries));
        localStorage.setItem('chart_metadata', JSON.stringify(metadata));
        localStorage.removeItem('chart_needs_refresh');
      }
      return chartEntries;
    } catch (err) {
      console.error('Error fetching chart entries:', err);
      setError(`Failed to fetch chart data: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Skip fetching entries if on the Empowerment Plans, Positive Affirmation, or Root Cause Analysis view pages (any subroute), or in test environment
    if (
      (typeof window !== 'undefined' && (
        window.location.pathname.includes('/empowerment-plan/view') ||
        window.location.pathname.includes('/positive-affirmation/view') ||
        window.location.pathname.includes('/root-cause-analysis/view')
      )) ||
      process.env.NODE_ENV === 'test'
    ) {
      setLoading(false);
      return;
    }
    fetchEntries();
  }, [user]);

  const loadNextPage = async () => {
    if (pagination.page < pagination.totalPages) {
      await fetchEntries(pagination.page + 1);
    }
  };

  const loadPreviousPage = async () => {
    if (pagination.page > 1) {
      await fetchEntries(pagination.page - 1);
    }
  };

  const setPage = async (page: number) => {
    if (page >= 1 && page <= pagination.totalPages) {
      await fetchEntries(page);
    }
  };

  const addEntry = async (entry: Omit<Entry, 'id' | 'userId' | 'timestamp' | 'isFavorite' | 'date'>) => {
    try {
      // Get the current user's ID token
      const token = await user!.getIdToken();
      const response = await fetch('/api/entries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(entry),
      });
      if (!response.ok) {
        const data = await response.json();
        if (response.status === 403 && data.needsUpgrade) {
          throw { 
            message: 'You\'ve reached the limit of 5 entries on the free plan. Upgrade to premium for unlimited entries.',
            needsUpgrade: true 
          };
        }
        throw new Error(data.error || `Failed to add entry: ${response.status}`);
      }
      const newEntry = await response.json();
      if (pagination.page === 1) {
        setEntries(prev => {
          return [newEntry, ...prev];
        });
      } else {
        await fetchEntries(1);
      }
      setHasLoadedAllEntries(false);
      localStorage.setItem('chart_needs_refresh', 'true');
      return newEntry;
    } catch (err: any) {
      console.error('Error adding entry:', err);
      throw err;
    }
  };

  const toggleFavorite = async (entryId: string) => {
    const entry = entries.find(e => e.id === entryId) || allEntries.find(e => e.id === entryId);
    if (!entry) return;
    try {
      const token = await user!.getIdToken();
      const response = await fetch(`/api/entries/${entryId}/favorite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isFavorite: !entry.isFavorite }),
      });
      if (!response.ok) {
        throw new Error('Failed to update favorite status');
      }
      const updatedEntry = { ...entry, isFavorite: !entry.isFavorite };
      setEntries(prev => prev.map(e => e.id === entryId ? updatedEntry : e));
      if (hasLoadedAllEntries) {
        setAllEntries(prev => prev.map(e => e.id === entryId ? updatedEntry : e));
      }
    } catch (err) {
      console.error('Error toggling favorite:', err);
      throw new Error('Failed to toggle favorite');
    }
  };

  const getEntry = (entryId: string) => {
    return entries.find(entry => entry.id === entryId) || 
           allEntries.find(entry => entry.id === entryId);
  };

  const searchEntries = (query: string) => {
    // Use allEntries if available for more complete search results
    const sourceEntries = hasLoadedAllEntries ? allEntries : entries;
    const lowercaseQuery = query.toLowerCase();
    
    return sourceEntries.filter(entry =>
      entry.emotion.toLowerCase().includes(lowercaseQuery) ||
      entry.summary.toLowerCase().includes(lowercaseQuery) ||
      entry.description.toLowerCase().includes(lowercaseQuery) ||
      entry.location.toLowerCase().includes(lowercaseQuery) ||
      entry.action.toLowerCase().includes(lowercaseQuery)
    );
  };

  const filterEntries = (filter: 'all' | 'favorites') => {
    // Use allEntries if available for more complete filtering
    const sourceEntries = hasLoadedAllEntries ? allEntries : entries;
    
    if (filter === 'favorites') {
      return sourceEntries.filter(entry => entry.isFavorite);
    }
    return sourceEntries;
  };

  return (
    <EntriesContext.Provider value={{ 
      entries, 
      allEntries,
      loading,
      error,
      pagination,
      addEntry, 
      toggleFavorite, 
      getEntry,
      searchEntries,
      filterEntries,
      refreshEntries: () => fetchEntries(1),
      loadNextPage,
      loadPreviousPage,
      setPage,
      loadAllEntries,
      fetchChartEntries
    }}>
      {children}
    </EntriesContext.Provider>
  );
}
