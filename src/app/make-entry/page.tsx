'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import { useEntries } from '@/context/EntriesContext';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import SuccessModal from '@/components/ui/SuccessModal';
import SignInPrompt from '@/components/auth/SignInPrompt';
import LoadingHeart from '@/components/ui/LoadingHeart';
import UpgradePrompt from '@/components/subscription/UpgradePrompt';
import { useOnboarding } from '@/context/OnboardingContext';
import logger from '@/utils/logger';
import { TOUR_IDS } from '@/components/onboarding/tours';
import dynamic from 'next/dynamic';
import { trackPerformance } from '@/utils/performance';
import { preloadCommonData } from '@/utils/prefetch';

// Import SimpleEntry for fallback
import SimpleEntry from '@/components/entry/SimpleEntry';

// Track overall page performance - enable logs for testing
const pagePerformance = trackPerformance('MakeEntryPage-Load', true, true);

// Use dynamic import with noSSR option to ensure the component only loads on the client side
const EntryWrapper = dynamic(
  () => {
    // Track performance of EntryWrapper dynamic import - enable logs for testing
    const tracker = trackPerformance('EntryWrapper-DynamicImport', true, true);
    
    return import('@/components/entry/EntryWrapper')
      .then((mod) => {
        tracker.mark('EntryWrapper module imported');
        return mod.default;
      })
      .catch((err) => {
        console.error('Failed to load EntryWrapper:', err);
        tracker.mark('Import error');
        throw err;
      });
  },
  {
    ssr: false,
    loading: () => {
      pagePerformance.mark('EntryWrapper loading placeholder shown');
      return (
        <div className="p-4 flex flex-col items-center justify-center">
          <LoadingHeart />
          <p className="text-center mt-4 text-gray-600 dark:text-gray-300">
            Loading entry form...
          </p>
        </div>
      );
    }
  }
);

// Define valid routes
const ACTION_ROUTES = {
  log: '/home',
  empowerment: '/empowerment-plan',
  'view-empowerment': '/empowerment-plan/view',
  affirmation: '/positive-affirmation',
  'view-affirmation': '/positive-affirmation/view',
  'root-cause': '/root-cause-analysis',
  'view-root-cause': '/root-cause-analysis/view'
} as const;

type ActionType = keyof typeof ACTION_ROUTES;

// Debug function to check if action exists in routes
function isValidAction(action: string): action is ActionType {
  console.log('Checking if action is valid:', {
    action,
    type: typeof action,
    availableActions: Object.keys(ACTION_ROUTES),
    exactMatch: Object.keys(ACTION_ROUTES).includes(action),
    inOperator: action in ACTION_ROUTES
  });
  return action in ACTION_ROUTES;
}

export default function MakeEntryPage() {
  const router = useRouter();
  const { addEntry, refreshEntries } = useEntries();
  const { user, loading: authLoading } = useAuth();
  const { currentTourId, hasCompletedCurrentPageTour, startOnboarding } = useOnboarding();
  const [showSuccess, setShowSuccess] = useState(false);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);
  const [hasReachedLimit, setHasReachedLimit] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [prefetchStarted, setPrefetchStarted] = useState(false);

  // Track component mount time
  useEffect(() => {
    pagePerformance.mark('Component mounted');
    
    // End performance tracking when component unmounts
    return () => {
      pagePerformance.end();
    };
  }, []);

  // Prefetch emotion data as soon as user is available
  useEffect(() => {
    const prefetchEmotionData = async () => {
      if (user && !prefetchStarted) {
        setPrefetchStarted(true);
        
        const prefetchTracker = trackPerformance('EmotionData-Prefetch', true, true);
        prefetchTracker.mark('Starting prefetch');
        
        try {
          await preloadCommonData(user);
          prefetchTracker.mark('Prefetch completed');
        } catch (error) {
          console.error('Error prefetching emotion data:', error);
          prefetchTracker.mark('Prefetch error');
        } finally {
          prefetchTracker.end();
        }
      }
    };
    
    prefetchEmotionData();
  }, [user, prefetchStarted]);

  // Add debugging for router navigation - move this up to ensure consistent hook order
  useEffect(() => {
    console.log('Router ready state:', router);
  }, [router]);

  // Handle dynamic import errors
  useEffect(() => {
    pagePerformance.mark('Setting up error handlers');
    
    const handleError = () => {
      console.error('Failed to load EntryWrapper component');
      pagePerformance.mark('EntryWrapper load error');
      setLoadError(true);
    };

    // Listen for chunk load errors
    window.addEventListener('error', (event) => {
      if (event.message?.includes('ChunkLoadError') || 
          event.message?.includes('Loading chunk') ||
          event.error?.message?.includes('Loading chunk')) {
        handleError();
      }
    });

    return () => {
      window.removeEventListener('error', handleError);
    };
  }, []);

  // Check if user has reached the free entry limit
  useEffect(() => {
    const checkEntryLimit = async () => {
      if (!user) return;
      
      try {
        pagePerformance.mark('Checking subscription status');
        setCheckingSubscription(true);
        const token = await user.getIdToken();
        
        // [2025-05-17] Updated to handle mobile SSO authentication flow
        // Only validate subscription explicitly when needed, not during auth flow
        const isAuthFlow = window.performance && 
          (Date.now() - (window.performance.timing?.navigationStart || Date.now()) < 30000); // If loaded in last 30 seconds
          
        const url = isAuthFlow 
          ? '/api/user/data?validateSubscription=false'  // Skip validation during auth flow
          : '/api/user/data?validateSubscription=true';  // Validate during normal use
        
        console.log('[MakeEntry] Fetching user data', { isAuthFlow });
        
        const response = await fetch(url, {
          headers: {
            'Authorization': `Bearer ${token}`,
            ...(isAuthFlow ? { 'x-auth-flow': 'true' } : {})
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          const userData = data.userData;
          pagePerformance.mark('Subscription data loaded');
          
          // If user is on free plan and already has 5+ entries
          if (userData.subscriptionStatus !== 'active' && (userData.entryCount || 0) >= 5) {
            // Show the UpgradePrompt modal directly - no in-page overlay
            setShowUpgradePrompt(true);
          }
        }
      } catch (err) {
        console.error('Error checking subscription status:', err);
        pagePerformance.mark('Subscription check error');
      } finally {
        setCheckingSubscription(false);
      }
    };
    
    checkEntryLimit();
  }, [user]);

  // Start tour when page loads if not completed
  useEffect(() => {
    logger.debug('MakeEntryPage mount:', {
      currentTourId,
      hasCompletedCurrentPageTour
    });
    
    if (!hasCompletedCurrentPageTour && !currentTourId) {
      logger.debug('Starting onboarding');
      startOnboarding();
    }
  }, [currentTourId, hasCompletedCurrentPageTour, startOnboarding]);

  const handleMaybeLater = () => {
    // Close the overlay and navigate back to home using window.location
    setHasReachedLimit(false);
    console.log('Redirecting to home page using window.location');
    window.location.href = '/home';
  };

  const handleComplete = async (formData: {
    emotion: string;
    location: string;
    description: string;
    action: string;
    summary: string;
  }) => {
    try {
      const isViewAction = formData.action.startsWith('view-');
      
      // For view actions, still create an entry but with a regular action type
      // This ensures we have a record of the emotion/situation even when viewing existing items
      try {
        // Determine the appropriate action and type based on the view action
        const actionForEntry = isViewAction 
          ? formData.action.replace('view-', 'log-viewing-') // e.g., 'view-root-cause' becomes 'log-viewing-root-cause'
          : formData.action;
        
        // Determine the type based on the original action
        const actionType = formData.action.includes('affirmation') ? 'positiveAffirmation' : 
                          formData.action.includes('empowerment') ? 'empowermentPlan' :
                          formData.action.includes('root-cause') ? 'rootCause' : undefined;
          
        await addEntry({
          emotion: formData.emotion.toUpperCase(),
          summary: formData.summary || formData.description.substring(0, 50) + '...',
          description: formData.description,
          location: formData.location,
          action: actionForEntry,
          type: actionType,
          positiveAffirmation: formData.action === 'affirmation' ? {
            currentSituation: formData.description,
            negativeThoughts: '',
            affirmationStatement: '',
            evidence: '',
            dailyPractice: '',
            completedAt: new Date().toISOString()
          } : undefined,
          rootCauseAnalysis: formData.action === 'root-cause' ? {
            situation: formData.description,
            thoughts: '',
            emotions: '',
            behavior: '',
            rootCause: '',
            whyFelt: '',
            whyImpactful: '',
            whyThink: '',
            finalRootCause: '',
            completedAt: new Date().toISOString()
          } : undefined
        });
        
        // Refresh entries to ensure latest data
        await refreshEntries();

        // [2024-06-09] Entry-based lesson completion logic for lessons 4 & 5
        // After a new entry is created, check if we should update lesson 4 or 5 progress
        try {
          if (!user) throw new Error('User not authenticated');
          // Fetch user's lesson completions
          const token = await user.getIdToken();
          const completionsRes = await fetch('/api/lessons/completion', {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const completionsData = await completionsRes.json();
          const completions: Array<{ lessonId: string; completedAt: string | null }> = completionsData.completions || [];
          const isLessonCompleted = (lessonId: number): boolean => {
            const record = completions.find((c) => String(c.lessonId) === String(lessonId));
            return !!(record && record.completedAt);
          };
          // [2025-01-14] Use timezone-aware date calculation for lesson 4 & 5 completion tracking
          const userTimezone = localStorage.getItem('userTimezone') || 
            Intl.DateTimeFormat().resolvedOptions().timeZone;
          const entryDate = (() => {
            try {
              const now = new Date();
              return new Intl.DateTimeFormat('en-CA', { 
                timeZone: userTimezone 
              }).format(now); // Returns YYYY-MM-DD format
            } catch {
              // Fallback to UTC if timezone fails
              return new Date().toISOString().split('T')[0];
            }
          })();
          // If lesson 3 is completed and lesson 4 is not, update lesson 4
          if (isLessonCompleted(3) && !isLessonCompleted(4)) {
            await fetch('/api/lessons/completion', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                lessonId: 4,
                completionType: 'entry_based',
                entryDate
              })
            });
          } else if (isLessonCompleted(4) && !isLessonCompleted(5)) {
            // If lesson 4 is completed and lesson 5 is not, update lesson 5
            await fetch('/api/lessons/completion', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                lessonId: 5,
                completionType: 'entry_based',
                entryDate
              })
            });
          }
        } catch (e) {
          console.error('Error updating entry-based lesson completion:', e);
        }
        
      } catch (err: any) {
        if (err.needsUpgrade) {
          setShowUpgradePrompt(true);
          return;
        }
        throw err;
      }
      
      // Only show success message if not a view action
      setShowSuccess(!isViewAction);
      
      if (!isValidAction(formData.action)) {
        console.error('Invalid action type:', formData.action);
        router.push('/home');
        return;
      }
      
      const baseRoute = ACTION_ROUTES[formData.action as ActionType];
      const route = isViewAction 
        ? `${baseRoute}?emotion=${encodeURIComponent(formData.emotion.toUpperCase())}`
        : baseRoute;
      
      // For view actions, redirect immediately without any delay
      if (isViewAction || !baseRoute.includes('lesson')) {
        console.log('Performing immediate redirect to:', route);
        router.push(route);
      } else {
        // Only keep delay for lesson pages
        const delay = 1000; // Consistent delay for lesson pages
        console.log('Scheduling delayed redirect for lesson page:', {
          route,
          delay
        });
        setTimeout(() => {
          router.push(route);
        }, delay);
      }
      
    } catch (error) {
      console.error('Error in handleComplete:', error);
      alert('Failed to create entry. Please try again.');
    }
  };

  // Show loading state while auth is being determined
  if (authLoading || checkingSubscription) {
    pagePerformance.mark('Showing loading state');
    return (
      <Layout title="New Entry">
        <LoadingHeart />
      </Layout>
    );
  }

  // Only show sign in prompt after we're sure there's no user
  if (!user) {
    pagePerformance.mark('Showing sign in prompt');
    return (
      <Layout title="New Entry">
        <SignInPrompt />
      </Layout>
    );
  }

  pagePerformance.mark('Rendering entry form');
  return (
    <Layout title="New Entry" showBack={true}>
      <Card className="animate-fade-in p-6">
        <div className="make-entry-container relative">
          {loadError ? (
            <div>
              <p className="text-amber-600 mb-4">The conversational entry form couldn't be loaded. Using simple form instead.</p>
              <SimpleEntry onComplete={handleComplete} />
            </div>
          ) : (
            <EntryWrapper onComplete={handleComplete} />
          )}
        </div>
      </Card>
      
      <SuccessModal
        isOpen={showSuccess}
        onClose={() => setShowSuccess(false)}
        message="Entry created successfully!"
      />

      {showUpgradePrompt && (
        <UpgradePrompt onClose={() => {
          setShowUpgradePrompt(false);
          // Also navigate to home when closed
          console.log('Navigating to home from make-entry after closing UpgradePrompt');
          window.location.href = window.location.origin + '/home';
        }} />
      )}
    </Layout>
  );
}
