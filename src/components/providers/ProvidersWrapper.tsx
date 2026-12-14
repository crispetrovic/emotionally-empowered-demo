'use client';

import { usePathname } from 'next/navigation';
import { EntriesProvider } from '@/context/EntriesContext';
import { useEffect } from 'react';

// Pages that need EntriesProvider
const ENTRIES_PAGES = [
  '/chart',
  '/history',
  '/make-entry',
  '/root-cause-analysis',
  '/empowerment-plan',
  '/positive-affirmation',
  '/home'  // Since it has EmotionJourney, EmotionTrend, ActivityCalendar
];

export default function ProvidersWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  // Check if current path needs EntriesProvider
  const needsEntriesProvider = ENTRIES_PAGES.some(page => 
    pathname?.startsWith(page)
  );

  // Log provider usage for debugging
  useEffect(() => {
    console.log('[PROVIDERS] Current path:', pathname);
    console.log('[PROVIDERS] Needs EntriesProvider:', needsEntriesProvider);
  }, [pathname, needsEntriesProvider]);

  if (!needsEntriesProvider) {
    return <>{children}</>;
  }

  return <EntriesProvider>{children}</EntriesProvider>;
} 