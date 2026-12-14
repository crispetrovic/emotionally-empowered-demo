'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { trackPerformance } from '@/utils/performance';
import LoadingHeart from '@/components/ui/LoadingHeart';
import { useEmotions } from '@/context/EmotionsContext';

// Use dynamic import for ConversationalEntry
const ConversationalEntry = dynamic(
  () => {
    // Track performance of dynamic import with logging enabled
    const tracker = trackPerformance('ConversationalEntry-Load', true, true);
    
    return import('./ConversationalEntry')
      .then((mod) => {
        tracker.mark('Component imported');
        return mod.default;
      })
      .catch((err) => {
        console.error('Error loading ConversationalEntry:', err);
        tracker.mark('Import error');
        throw err;
      });
  },
  {
    loading: () => (
      <div className="entry-loading flex flex-col items-center justify-center py-8">
        <LoadingHeart />
        <p className="text-center mt-4 text-gray-600 dark:text-gray-300">
          Loading conversation...
        </p>
      </div>
    ),
    ssr: false,
  }
);

interface EntryWrapperProps {
  onComplete: (data: {
    emotion: string;
    location: string;
    description: string;
    action: string;
    summary: string;
  }) => void;
}

export default function EntryWrapper({ onComplete }: EntryWrapperProps) {
  const [isReady, setIsReady] = useState(false);
  const performanceTracker = trackPerformance('EntryWrapper-Render', true, true);
  const { emotions, loading: emotionsLoading } = useEmotions();

  // Track when component is mounted and rendered
  useEffect(() => {
    performanceTracker.mark('Component mounted');
    
    // Mark when component is fully ready
    if (!emotionsLoading) {
      performanceTracker.mark('Emotions already loaded: ' + emotions.length);
      setIsReady(true);
    }
    
    return () => {
      performanceTracker.end();
    };
  }, []);
  
  // Track when emotions are loaded
  useEffect(() => {
    if (!emotionsLoading && emotions.length > 0) {
      performanceTracker.mark(`Emotions loaded: ${emotions.length}`);
      setIsReady(true);
    }
  }, [emotions, emotionsLoading]);

  // Wait for emotions to be prefetched before rendering the entry form
  if (emotionsLoading) {
    return (
      <div className="entry-loading flex flex-col items-center justify-center py-8">
        <LoadingHeart />
        <p className="text-center mt-4 text-gray-600 dark:text-gray-300">
          Loading emotions data...
        </p>
      </div>
    );
  }

  return <ConversationalEntry onComplete={onComplete} />;
} 