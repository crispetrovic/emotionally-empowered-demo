import { useState } from 'react';
import { Entry } from '@/types/entry';

interface UseEntriesState {
  entries: Entry[];
  loading: boolean;
  error: string | null;
}

export function useEntries() {
  const [state, setState] = useState<UseEntriesState>({
    entries: [],
    loading: false,
    error: null
  });

  const setLoading = (loading: boolean) => {
    setState(prev => ({ ...prev, loading }));
  };

  const setError = (error: string | null) => {
    setState(prev => ({ ...prev, error }));
  };

  const setEntries = (updater: (prev: Entry[]) => Entry[]) => {
    setState(prev => ({ ...prev, entries: updater(prev.entries) }));
  };

  const addEntry = async (entry: Omit<Entry, 'id' | 'userId' | 'timestamp' | 'isFavorite'>) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/entries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(entry),
      });
      
      if (!response.ok) {
        const data = await response.json();
        
        // Check if this is a subscription limit error
        if (response.status === 403 && data.needsUpgrade) {
          throw { message: 'Subscription limit reached', needsUpgrade: true };
        }
        
        throw new Error(data.error || 'Failed to create entry');
      }
      
      const newEntry = await response.json();
      setEntries(prev => [newEntry, ...prev]);
      return newEntry;
    } catch (err: any) {
      console.error('Error adding entry:', err);
      setError(err.message || 'Failed to create entry');
      // Re-throw to allow components to handle the error
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    ...state,
    addEntry
  };
} 