'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { doc, getDoc, setDoc, getFirestore, Firestore } from 'firebase/firestore';
import { TOUR_IDS } from '@/components/onboarding/tours';
import { usePathname } from 'next/navigation';
import logger from '@/utils/logger';
import { waitForSelector } from '@/utils/waitForSelector';
import { useIsMobile } from '@/hooks/useIsMobile';

interface OnboardingContextType {
  hasCompletedOnboarding: boolean;
  hasSkippedOnboarding: boolean;
  startOnboarding: () => void;
  completeTour: (tourId: string, action: 'skip' | 'complete') => void;
  currentTourId: string | null;
  setCurrentTourId: (tourId: string | null) => void;
  startTour: (tourId: string) => void;
  availableTourForCurrentPage: string | null;
  hasCompletedCurrentPageTour: boolean;
  isLoading: boolean;
}

const OnboardingContext = createContext<OnboardingContextType>({
  hasCompletedOnboarding: false,
  hasSkippedOnboarding: false,
  startOnboarding: () => {},
  completeTour: () => {},
  currentTourId: null,
  setCurrentTourId: () => {},
  startTour: () => {},
  availableTourForCurrentPage: null,
  hasCompletedCurrentPageTour: false,
  isLoading: true,
});

export const useOnboarding = () => useContext(OnboardingContext);

interface OnboardingProviderProps {
  children: ReactNode;
}

// Map of paths to their corresponding tour IDs
const PATH_TO_TOUR_MAP: Record<string, string> = {
  '/': TOUR_IDS.WELCOME,
  '/home': TOUR_IDS.WELCOME,
  '/make-entry': TOUR_IDS.WELCOME,
  '/history': TOUR_IDS.WELCOME,
  '/chart': TOUR_IDS.WELCOME,
  '/tools': TOUR_IDS.WELCOME,
  '/resources': TOUR_IDS.WELCOME,
  '/good-vibes': TOUR_IDS.VIBE,
  '/lessons': TOUR_IDS.LESSONS,
  '/emotions': TOUR_IDS.EMOTIONS,
};

export function OnboardingProvider({ children }: OnboardingProviderProps) {
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [hasSkippedOnboarding, setHasSkippedOnboarding] = useState(false);
  const [currentTourId, setCurrentTourId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const db = (typeof window !== 'undefined' ? getFirestore() : undefined) as Firestore;;
  const pathname = usePathname();
  const isMobile = typeof window !== 'undefined' ? window.innerWidth <= 768 : false;

  // Debug log the current pathname
  useEffect(() => {
    logger.debug('Current pathname and mapping:', {
      pathname,
      mappedTour: pathname ? PATH_TO_TOUR_MAP[pathname] : null,
      allMappings: PATH_TO_TOUR_MAP
    });
  }, [pathname]);

  // Get the available tour for the current page
  const availableTourForCurrentPage = pathname ? PATH_TO_TOUR_MAP[pathname] ?? null : null;
  
  // Check if the current page's tour has been completed
  const hasCompletedCurrentPageTour = hasCompletedOnboarding;

  // Load onboarding state
  useEffect(() => {
    let mounted = true;
    
    // Don't do anything if we don't have a user yet
    if (!user) {
      console.log('Waiting for user authentication...');
      return;
    }
    
    console.log('User authenticated, loading onboarding state:', {
      userId: user.uid,
      pathname,
      timestamp: new Date().toISOString()
    });
    
    setIsLoading(true);
    
    const loadOnboardingState = async () => {
      try {
        console.log('Fetching user document from Firebase...');
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userRef);
        const data = userDoc.data();
        
        if (!mounted) {
          console.log('Component unmounted during fetch, aborting');
          return;
        }

        console.log('Firebase data retrieved:', {
          exists: userDoc.exists(),
          data: {
            hasCompletedOnboarding: data?.hasCompletedOnboarding,
            hasSkippedOnboarding: data?.hasSkippedOnboarding,
            completedTours: data?.completedTours,
            skippedTours: data?.skippedTours
          }
        });

        // Get the final state values
        const hasCompleted = data?.hasCompletedOnboarding ?? false;
        const hasSkipped = data?.hasSkippedOnboarding ?? false;

        // Clean up old data structure if it exists
        if (data?.completedTours || data?.skippedTours) {
          console.log('Found old tour data, cleaning up...');
          
          // Create update object with only the fields we want to keep
          const updateData = {
            hasCompletedOnboarding: hasCompleted,
            hasSkippedOnboarding: hasSkipped,
            lastModified: new Date().toISOString()
          };
          
          console.log('Updating Firebase document with:', updateData);
          await setDoc(userRef, updateData, { merge: true });
          console.log('Firebase cleanup completed');
        }
        
        if (mounted) {
          console.log('Updating local state:', {
            hasCompletedOnboarding: hasCompleted,
            hasSkippedOnboarding: hasSkipped
          });
          setHasCompletedOnboarding(hasCompleted);
          setHasSkippedOnboarding(hasSkipped);
          setIsLoading(false);
        }
        
      } catch (error) {
        console.error('Error loading onboarding state:', error);
        if (mounted) {
          setHasCompletedOnboarding(false);
          setHasSkippedOnboarding(false);
          setIsLoading(false);
        }
      }
    };

    loadOnboardingState();
    return () => { 
      mounted = false;
      console.log('OnboardingContext cleanup');
    };
  }, [user, db, pathname]);

  const completeTour = useCallback(async (tourId: string, action: 'skip' | 'complete') => {
    console.log('completeTour called with:', { tourId, action, userId: user?.uid });
    
    logger.debug('completeTour called with:', {
      tourId,
      action,
      currentUser: user?.uid,
      currentTourId
    });

    if (!user) {
      console.error('Cannot complete tour: No user found');
      logger.error('Cannot complete tour: No user found');
      return;
    }

    try {
      // Update local state first
      console.log('Updating local state...');
      setCurrentTourId(null);
      setHasCompletedOnboarding(true);
      setHasSkippedOnboarding(action === 'skip');

      // Update Firebase with only the boolean flags
      const userRef = doc(db, 'users', user.uid);
      
      console.log('Attempting Firebase update...');
      const updateData = {
        hasCompletedOnboarding: true,
        hasSkippedOnboarding: action === 'skip',
        lastModified: new Date().toISOString()
      };
      
      // Use setDoc without merge to remove old fields
      await setDoc(userRef, updateData, { merge: true });
      
      console.log('Firebase update completed');

      // Verify the update
      const verifyDoc = await getDoc(userRef);
      console.log('Database update verification:', {
        success: verifyDoc.exists(),
        hasCompletedOnboarding: verifyDoc.data()?.hasCompletedOnboarding,
        hasSkippedOnboarding: verifyDoc.data()?.hasSkippedOnboarding
      });

    } catch (error) {
      console.error('Error in completeTour:', error);
      logger.error('Error in completeTour:', {
        error,
        tourId,
        action,
        userId: user.uid,
        stack: error instanceof Error ? error.stack : undefined
      });
      
      // Revert local state on error
      console.log('Reverting local state due to error');
      setHasCompletedOnboarding(false);
      setHasSkippedOnboarding(false);
      throw error;
    }
  }, [user, db, currentTourId]);

  const startTour = async (tourId: string) => {
    // Log all relevant state immediately
    console.log('startTour called with state:', {
      tourId,
      isLoading,
      currentTourId,
      hasCompletedOnboarding,
      hasSkippedOnboarding,
      availableTourForCurrentPage,
      pathname,
      timestamp: new Date().toISOString()
    });

    // Safety check: if we're still loading, don't start
    if (isLoading) {
      console.log('Cannot start tour - still loading state');
      return;
    }

    // Safety check: if either completion flag is true, don't start
    if (hasCompletedOnboarding || hasSkippedOnboarding) {
      console.log('Cannot start tour - already completed or skipped:', {
        hasCompletedOnboarding,
        hasSkippedOnboarding
      });
      return;
    }

    // Safety check: ensure we have a valid tour ID that matches the current page
    if (!tourId || (availableTourForCurrentPage && tourId !== availableTourForCurrentPage)) {
      console.log('Cannot start tour - invalid tour ID for current page:', {
        requestedTourId: tourId,
        availableTourForCurrentPage
      });
      return;
    }

    // Safety check: ensure no tour is currently running
    if (currentTourId) {
      console.log('Cannot start tour - another tour is running:', currentTourId);
      return;
    }

    // Wait for nav selector on mobile for welcome tour
    if (tourId === TOUR_IDS.WELCOME && isMobile) {
      try {
        await waitForSelector('[data-nav-mobile="home"]', 3000);
      } catch (e) {
        console.warn('Mobile nav not found, cannot start tour:', e);
        return;
      }
    }

    // All checks passed, start the tour
    console.log('Starting tour:', tourId);
    setCurrentTourId(tourId);
  };

  const startOnboarding = () => {
    logger.debug('startOnboarding called:', {
      availableTourForCurrentPage,
      isLoading,
      currentTourId,
      hasCompletedOnboarding,
      hasSkippedOnboarding
    });

    if (!availableTourForCurrentPage || isLoading || hasCompletedOnboarding || hasSkippedOnboarding) {
      logger.debug('Cannot start onboarding - conditions not met:', {
        noTourAvailable: !availableTourForCurrentPage,
        isLoading,
        hasCompletedOnboarding,
        hasSkippedOnboarding
      });
      return;
    }

    setCurrentTourId(availableTourForCurrentPage);
    logger.debug('Onboarding started', { tour: availableTourForCurrentPage });
  };

  return (
    <OnboardingContext.Provider value={{
      hasCompletedOnboarding,
      hasSkippedOnboarding,
      startOnboarding,
      completeTour,
      currentTourId,
      setCurrentTourId,
      startTour,
      availableTourForCurrentPage,
      hasCompletedCurrentPageTour,
      isLoading,
    }}>
      {children}
    </OnboardingContext.Provider>
  );
} 