import { useState, useEffect } from 'react';
import { getEmotions, Emotion } from '@/lib/emotions';
import { useAuth } from '@/context/AuthContext';
import logger from '@/utils/logger';

export function useEmotions() {
  const { user, loading: authLoading } = useAuth();
  const [emotions, setEmotions] = useState<Emotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchEmotions() {
      try {
        // Only fetch emotions if we have an authenticated user
        if (!user) {
          setError('Please sign in to view emotions');
          return;
        }

        const fetchedEmotions = await getEmotions();
        setEmotions(fetchedEmotions);
        setError(null);
      } catch (err: any) {
        logger.error('Error fetching emotions:', err instanceof Error ? err : new Error(String(err)));
        setError(err?.message || 'Failed to fetch emotions');
      } finally {
        setLoading(false);
      }
    }

    // Don't try to fetch emotions while auth is still loading
    if (!authLoading) {
      fetchEmotions();
    }
  }, [user, authLoading]);

  return { emotions, loading: loading || authLoading, error };
} 