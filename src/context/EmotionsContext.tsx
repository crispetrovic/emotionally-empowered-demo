'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Emotion, getEmotions } from '@/lib/emotions';
import { useAuth } from '@/context/AuthContext';
import { trackPerformance } from '@/utils/performance';

interface EmotionsContextType {
  emotions: Emotion[];
  loading: boolean;
  error: string | null;
}

const EmotionsContext = createContext<EmotionsContextType>({
  emotions: [],
  loading: true,
  error: null
});

export const useEmotions = () => useContext(EmotionsContext);

export function EmotionsProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [emotions, setEmotions] = useState<Emotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const emotionsTracker = trackPerformance('EmotionsContext-Load', true, true);

    const loadEmotions = async () => {
      try {
        emotionsTracker.mark('Starting emotions load');
        
        // Only attempt to load emotions if user is authenticated
        if (!user) {
          setLoading(false);
          emotionsTracker.mark('No user, skipping load');
          return;
        }
        
        // Try to get emotions (this will check for cached data from prefetch)
        emotionsTracker.mark('Fetching emotions');
        const fetchedEmotions = await getEmotions(user);
        
        if (!mounted) return;

        emotionsTracker.mark(`Received ${fetchedEmotions.length} emotions`);
        
        // Sort emotions by their order
        const sortedEmotions = fetchedEmotions.sort((a, b) => 
          (a.order || 999) - (b.order || 999)
        );
        setEmotions(sortedEmotions);
        setError(null);
        
        emotionsTracker.mark('Emotions loaded and sorted');
      } catch (err) {
        console.error('Error loading emotions:', err);
        emotionsTracker.mark('Error loading emotions');
        if (!mounted) return;
        // Don't show error to user, just load with empty emotions
        setEmotions([]);
      } finally {
        if (mounted) {
          setLoading(false);
          emotionsTracker.mark('Loading state completed');
        }
      }
    };

    // Don't try to fetch emotions while auth is still loading
    if (!authLoading) {
      loadEmotions();
    } else {
      emotionsTracker.mark('Auth still loading');
    }

    return () => {
      mounted = false;
      emotionsTracker.end();
    };
  }, [user, authLoading]);

  return (
    <EmotionsContext.Provider value={{ emotions, loading: loading || authLoading, error }}>
      {children}
    </EmotionsContext.Provider>
  );
} 