'use client';

import { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import React from 'react';
import { useRouter } from 'next/navigation';
import LoadingHeart from '@/components/ui/LoadingHeart';
import SignInPrompt from '@/components/auth/SignInPrompt';
import { Tour } from '@/components/onboarding/Tour';
import { lessonsTour, TOUR_IDS } from '@/components/onboarding/tours';
import { useOnboarding } from '@/context/OnboardingContext';
import PremiumFeatureNotice from '@/components/ui/PremiumFeatureNotice';
import UpgradePrompt from '@/components/subscription/UpgradePrompt';

// [2024-06-10] Enhanced diagnostics to identify component loading and rendering issues
console.log('[CLIENT COMPONENT] lessons/page.tsx - Loading in client mode');

// Create a specific error boundary for each problematic section
class IconsErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[ICONS ERROR BOUNDARY]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md">
          <h3 className="text-red-800 font-semibold">Icons Error</h3>
          <p className="text-red-700">{this.state.error?.message || 'Unknown error'}</p>
          <Button 
            onClick={() => this.setState({ hasError: false, error: null })}
            className="bg-red-600 hover:bg-red-700 text-white mt-2"
          >
            Try Again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Define the type for IconsComponent
type IconComponentProps = {
  size?: number;
  [key: string]: any;
};

type IconsType = {
  LockClosed?: React.ForwardRefExoticComponent<IconComponentProps & React.RefAttributes<SVGSVGElement>>;
  Check?: React.ForwardRefExoticComponent<IconComponentProps & React.RefAttributes<SVGSVGElement>>;
  [key: string]: any;
};

// Log detailed import information
console.log('lessons/page.tsx - About to import Icons');

// Wrap the import in a try/catch to see if that's where the error occurs
let IconsComponent: IconsType | null = null;
try {
  // Direct imports can't be in try/catch, so we use dynamic import instead
  IconsComponent = require('@/components/ui/Icons').Icons;
  console.log('lessons/page.tsx - Icons dynamically imported:', 
    IconsComponent ? 'Yes' : 'No', 
    'with keys:', Object.keys(IconsComponent || {})
  );
} catch (error) {
  console.error('❌ Error importing Icons:', error);
  IconsComponent = null;
}

import { LockIcon, CheckIcon } from 'lucide-react';
console.log('lessons/page.tsx - LockIcon imported:', !!LockIcon, 'CheckIcon imported:', !!CheckIcon);

import { preloadLessonsData } from '@/utils/prefetch';

// Define fallback components in case Icons component is undefined
const FallbackLockIcon = ({ size = 18, ...props }) => <LockIcon size={size} {...props} />;
const FallbackCheckIcon = ({ size = 14, ...props }) => <CheckIcon size={size} {...props} />;

// Log the fallbacks to confirm they're defined
console.log('Fallback icons created - LockIcon:', !!FallbackLockIcon, 'CheckIcon:', !!FallbackCheckIcon);

// Define standalone icon rendering functions for use in both components
// [2024-06-10] Enhanced protection against undefined components causing runtime errors
function renderLockIcon(size = 18) {
  console.log('renderLockIcon called with IconsComponent?.LockClosed available:', !!IconsComponent?.LockClosed);
  try {
    // Handle potential undefined Icons components gracefully
    return IconsComponent?.LockClosed ? <IconsComponent.LockClosed size={size} /> : <FallbackLockIcon size={size} />;
  } catch (e) {
    console.error('Error rendering lock icon:', e);
    return <FallbackLockIcon size={size} />;
  }
}

function renderCheckIcon(size = 14) {
  console.log('renderCheckIcon called with IconsComponent?.Check available:', !!IconsComponent?.Check);
  try {
    // Wrap the CheckIcon in a green container for consistency
    // Handle potential undefined Icons components gracefully 
    const CheckComponent = IconsComponent?.Check ? <IconsComponent.Check size={size} /> : <FallbackCheckIcon size={size} />;
    return (
      <div className="text-green-600">
        {CheckComponent}
      </div>
    );
  } catch (e) {
    console.error('Error rendering check icon:', e);
    return (
      <div className="text-green-600">
        <FallbackCheckIcon size={size} />
      </div>
    );
  }
}

// Move LessonContent and SafeLessonContent before the main component
// Update LessonContent component to use the standalone render functions
function LessonContent({ 
  lesson, 
  completionDate, 
  showLock 
}: { 
  lesson: { id: number | string; title: string; description: string; content?: string; challenge?: string; }; 
  completionDate: string | null;
  showLock: boolean;
}) {
  // [2024-06-10] Add detailed logging for component rendering
  console.log(`[LessonContent] Rendering for lesson ${lesson.id}, showLock: ${showLock}`, {
    completionDate,
    lessonData: lesson,
    hasLockIcon: !!IconsComponent?.LockClosed,
    hasCheckIcon: !!IconsComponent?.Check
  });

  // Log before any rendering attempts to see what's available
  try {
    return (
      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-4 items-center">
        <div className="flex items-center justify-center w-14 h-14 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-300">
          <div className="text-lg font-bold">{typeof lesson.id === 'number' ? lesson.id : parseInt(lesson.id) || '?'}</div>
        </div>
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold tracking-tight mb-1 line-clamp-1 text-gray-900 dark:text-white theme-transition">
              {lesson.title}
            </h3>
            <p className="text-gray-600 dark:text-gray-300 text-sm line-clamp-2 theme-transition">
              {lesson.description}
            </p>
            {completionDate && (
              <div className="mt-1 text-xs text-green-600 dark:text-green-400 theme-transition">
                Completed {new Date(completionDate).toLocaleDateString()}
              </div>
            )}
          </div>
          <div className="flex items-center justify-center ml-4">
            {completionDate ? (
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 theme-transition" data-testid={`completion-check-${lesson.id}`}>
                {renderCheckIcon()}
              </div>
            ) : (
              showLock ? (
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 theme-transition" data-testid={`lock-icon-${lesson.id}`}>
                  {renderLockIcon()}
                </div>
              ) : null
            )}
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('[LessonContent] Render error:', error);
    return (
      <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded theme-transition">
        <p className="text-red-600 dark:text-red-400 theme-transition">Error rendering lesson content: {String(error)}</p>
      </div>
    );
  }
}

// Create a wrapped version with error boundary
const SafeLessonContent = (props: { 
  lesson: { id: number | string; title: string; description: string; content?: string; challenge?: string; }; 
  completionDate: string | null;
  showLock: boolean;
}) => {
  return (
    <IconsErrorBoundary>
      <LessonContent {...props} />
    </IconsErrorBoundary>
  );
};

interface LessonCompletion {
  lessonId: string;
  completedAt: string;
}

// Utility: Count unique completion days for a lesson
function getUniqueCompletionDays(lessonId: number | string, completions: LessonCompletion[]): number {
  const stringLessonId = String(lessonId);
  const days = new Set(
    completions
      .filter(c => c.lessonId === stringLessonId && c.completedAt)
      .map(c => c.completedAt.split('T')[0])
  );
  return days.size;
}

// Utility: Strictly check if a lesson is fully completed (7 unique days for lessons 1 & 2)
function isLessonFullyCompleted(lessonId: number | string, completions: LessonCompletion[]): boolean {
  const numId = typeof lessonId === 'number' ? lessonId : parseInt(String(lessonId));
  if (numId === 1 || numId === 2) {
    return getUniqueCompletionDays(lessonId, completions) >= 7;
  }
  // For other lessons, fallback to any completion
  return completions.some(c => c.lessonId === String(lessonId));
}

export default function LessonsPage() {
  console.log('🔄 [LessonsPage] Component initializing');
  
  const { user } = useAuth();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completedLessons, setCompletedLessons] = useState<LessonCompletion[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showFixLesson5Button, setShowFixLesson5Button] = useState(false);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const router = useRouter();
  const { currentTourId, startOnboarding } = useOnboarding();
  const [userTimezone, setUserTimezone] = useState<string | null>(null);

  // Component mounted
  useEffect(() => {
    console.log('🔄 [LessonsPage] Component mounted');
    
    return () => {
      console.log('🔄 [LessonsPage] Component unmounting');
    };
  }, []);

  // Preload lessons data when component mounts
  useEffect(() => {
    console.log('🔄 [LessonsPage] Preload effect running, user:', !!user);
    if (user) {
      preloadLessonsData(user).catch(error => {
        console.error('❌ [LessonsPage] Error preloading lessons data:', error);
      });
    }
  }, [user]);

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

  // Function to fetch data
  const fetchData = async (forceRefresh = false) => {
    console.log('🔄 fetchData called with forceRefresh:', forceRefresh);
    
    if (!user) {
      console.log('No user authenticated, skipping data fetch');
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      
      // Get the current Firebase token
      const token = await user.getIdToken();
      
      // Determine if we're in a test environment (safer check)
      const isTestEnvironment = typeof process !== 'undefined' && 
        (process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID !== undefined);
      
      // [2025-05-17] Detect if this is part of the auth flow using more reliable signals
      const isAuthFlow = !isTestEnvironment && (
        // Check for recent sign-in - use metadata from Firebase
        user.metadata?.lastSignInTime && 
        (Date.now() - new Date(user.metadata.lastSignInTime).getTime() < 60000) // 1 minute
      );
      
      console.log('🔄 [LessonsPage] Fetching data', { 
        isAuthFlow, 
        forceRefresh,
        isTestEnvironment,
        lastSignInTime: user.metadata?.lastSignInTime
      });
      
      // Fetch lessons first
      const lessonsPromise = fetch('/api/lessons', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      // For lesson page, we should always validate subscription UNLESS we are in auth flow
      // This ensures premium lessons are properly restricted
      const userDataUrl = isAuthFlow 
        ? '/api/user/data?validateSubscription=false'
        : '/api/user/data?validateSubscription=true';
        
      console.log('🔄 [LessonsPage] User data URL:', userDataUrl);
      
      const userDataPromise = fetch(userDataUrl, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      // Get completion status - should always validate subscription
      const completionsPromise = fetch('/api/lessons/completion', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      // Get any specific check for lesson 5 (if needed)
      const lesson5CheckPromise = fetch('/api/admin/check-lesson5-status', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      // Wait for all promises to complete
      const [lessonsResponse, userDataResponse, completionsResponse, lesson5Response] = 
        await Promise.all([lessonsPromise, userDataPromise, completionsPromise, lesson5CheckPromise]);
      
      console.log('🔄 API responses received:', { 
        lessons: lessonsResponse.status, 
        userData: userDataResponse.status,
        completions: completionsResponse.status,
        lesson5: lesson5Response.status
      });
      
      // Process lessons
      if (lessonsResponse.ok) {
        const data = await lessonsResponse.json();
        setLessons(data.lessons);
        console.log('📚 Lessons data:', data.lessons.map((l: any) => ({ id: l.id, title: l.title })));
      } else {
        console.error('Failed to fetch lessons:', lessonsResponse.status);
        setError('Failed to load lessons. Please try again.');
      }
      
      // Process user data
      if (userDataResponse.ok) {
        const data = await userDataResponse.json();
        setUserData(data.userData);
        console.log('👤 User data received:', { 
          subscriptionStatus: data.userData?.subscriptionStatus,
          hasUserData: !!data.userData
        });
      } else {
        console.error('Failed to fetch user data:', userDataResponse.status);
      }
      
      // Process completions
      if (completionsResponse.ok) {
        const data = await completionsResponse.json();
        setCompletedLessons(data.completedLessons || []);
        console.log('✅ Completions data:', data.completedLessons);
      } else {
        console.error('Failed to fetch lesson completions:', completionsResponse.status);
        setCompletedLessons([]);
      }
      
      // Process lesson 5 check
      if (lesson5Response.ok) {
        const data = await lesson5Response.json();
        setShowFixLesson5Button(data.needsFixing || false);
        console.log('🔍 Lesson 5 check:', data);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  // Fetch user data and lesson completion status
  useEffect(() => {
    fetchData();
  }, [user]);

  // Check if user has active subscription
  const hasActiveSubscription = userData?.subscriptionStatus === 'active' || false;

  // Function to handle refresh
  const handleRefresh = () => {
    fetchData(true);
  };

  // Function to get completion date for a lesson (only if fully completed)
  const getLessonCompletionDate = (lessonId: number | string) => {
    const stringLessonId = String(lessonId);
    const numId = typeof lessonId === 'number' ? lessonId : parseInt(stringLessonId);
    // Only show completion date for lessons 1 & 2 if 7 unique days are completed
    if (numId === 1 || numId === 2) {
      if (!isLessonFullyCompleted(lessonId, completedLessons)) return null;
      // Find the latest completion date for this lesson
      const completions = completedLessons.filter(l => l.lessonId === stringLessonId);
      if (completions.length === 0) return null;
      // Get the latest date
      const latest = completions.reduce((a, b) => (a.completedAt > b.completedAt ? a : b));
      return new Date(latest.completedAt).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric'
      });
    }
    // For other lessons, show date if any completion exists
    const completion = completedLessons.find(lesson => lesson.lessonId === stringLessonId);
    if (!completion?.completedAt) return null;
    try {
      const date = new Date(completion.completedAt);
      if (isNaN(date.getTime())) return null;
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch { return null; }
  };

  // Function to check lesson 5 status when component mounts
  useEffect(() => {
    const checkStatus = async () => {
      if (!user) return;
      try {
        const token = await user.getIdToken();
        const response = await fetch('/api/admin/check-lesson5-status', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
      
        if (response.ok) {
          const data = await response.json();
          console.log('Lesson 5 status check:', data);
          setShowFixLesson5Button(!!data.needsFixing);
          
          // If lesson 5 needs fixing, automatically trigger the fix
          if (data.needsFixing) {
            await handleForceUnlockLesson5();
          }
        }
      } catch (error) {
        console.error('Error checking lesson 5 status:', error);
      }
    };
  
    checkStatus();
  }, [user]);

  // Function to force unlock lesson 5
  const handleForceUnlockLesson5 = async () => {
    if (!user) return;
    
    try {
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/force-unlock-lesson5', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        // Refresh the page data
        await fetchData(true);
      } else {
        console.error('Failed to force unlock lesson 5:', await response.text());
      }
    } catch (error) {
      console.error('Error forcing unlock of lesson 5:', error);
    }
  };

  // Function to check if a lesson is completed (for UI and unlock logic)
  const isLessonCompleted = (lessonId: number | string): boolean => {
    return isLessonFullyCompleted(lessonId, completedLessons);
  };

  // Function to check if a lesson is unlocked
  const isLessonUnlocked = (lessonId: number | string): boolean => {
    const numId = typeof lessonId === 'number' ? lessonId : parseInt(String(lessonId));
    // Lesson 1 is always unlocked
    if (numId === 1) return true;
    // For lesson 2, require lesson 1 to be fully completed (7 days)
    if (numId === 2) return isLessonFullyCompleted(1, completedLessons);
    // For lesson 3, require lesson 2 to be fully completed (7 days)
    if (numId === 3) return isLessonFullyCompleted(2, completedLessons);
    // For other lessons, keep existing logic (previous lesson completed)
    return isLessonCompleted(numId - 1);
  };

  // [2024-06-09] Component debug wrapper to identify undefined components
  const DebugWrapper: React.FC<{ children: React.ReactNode; componentName: string }> = ({ 
    children, 
    componentName 
  }) => {
    console.log(`Rendering component: ${componentName}`);
    // Removed try/catch to avoid any server/client component issues
    return <>{children}</>;
  };

  // Before returning the JSX
  console.log('🔄 [LessonsPage] Rendering with state:', { 
    hasUser: !!user, 
    loading, 
    hasError: !!error, 
    lessonsCount: lessons.length,
    completionsCount: completedLessons.length
  });
  
  if (loading) {
    return (
      <DebugWrapper componentName="LoadingLayout">
        <Layout title="Lessons">
          <div className="flex justify-center items-center h-64">
            <LoadingSpinner />
          </div>
        </Layout>
      </DebugWrapper>
    );
  }

  if (error) {
    return (
      <DebugWrapper componentName="ErrorLayout">
        <Layout title="Lessons">
          <div className="text-center p-4">
            <p className="text-red-500">{error}</p>
            <Button onClick={handleRefresh} className="mt-4">
              Try Again
            </Button>
          </div>
        </Layout>
      </DebugWrapper>
    );
  }

  if (!user) {
    return (
      <DebugWrapper componentName="SignInLayout">
        <Layout title="Lessons">
          <SignInPrompt />
        </Layout>
      </DebugWrapper>
    );
  }

  // [2024-06-09] Check all components before rendering
  console.log('LessonsPage about to render - components available:', {
    Layout: !!Layout,
    Card: !!Card, 
    Button: !!Button,
    LoadingSpinner: !!LoadingSpinner,
    Link: !!Link,
    Tour: !!Tour,
    Icons: !!IconsComponent,
    DebugWrapper: !!DebugWrapper
  });

  // [2024-06-09] Debug wrapper for event handlers with proper TypeScript types
  const safeEventHandler = <T extends (...args: any[]) => any>(name: string, fn: T): T => {
    console.log(`Creating safe event handler for: ${name}`);
    try {
      if (typeof fn !== 'function') {
        console.error(`Event handler for ${name} is not a function:`, fn);
        return ((() => console.log(`Fallback handler for ${name}`)) as unknown as T);
      }
      return ((...args: Parameters<T>): ReturnType<T> => {
        console.log(`Event handler ${name} called`);
        return fn(...args);
      }) as T;
    } catch (error) {
      console.error(`Error creating safe handler for ${name}:`, error);
      return ((() => console.log(`Error handler for ${name}`)) as unknown as T);
    }
  };

  // Wrap the event handlers with the safe wrapper
  const safeHandleRefresh = safeEventHandler('handleRefresh', handleRefresh);
  const safeHandleForceUnlockLesson5 = safeEventHandler('handleForceUnlockLesson5', handleForceUnlockLesson5);

  // [2024-06-09] Trace component rendering
  console.log('LessonsPage - About to render');

  // Handle click on any lesson beyond lesson 1 for free users
  const handleLessonClick = (lessonId: number | string, isUnlocked: boolean, event: React.MouseEvent) => {
    console.log('Lesson click handler', { lessonId, isUnlocked, hasActiveSubscription: userData?.subscriptionStatus === 'active' });
    
    // If this is any lesson beyond lesson 1, and user doesn't have active subscription, show upgrade prompt
    const numericLessonId = typeof lessonId === 'number' ? lessonId : parseInt(String(lessonId));
    if (numericLessonId > 1 && isUnlocked && userData?.subscriptionStatus !== 'active') {
      event.preventDefault();
      console.log(`Showing upgrade prompt for lesson ${lessonId}`);
      setShowUpgradePrompt(true);
      return;
    }
    
    // For all other cases, allow normal navigation
  };

  return (
    <Layout title="Lessons">
      <div>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4 theme-transition">Lessons</h1>
          <p className="text-gray-600 dark:text-gray-300 theme-transition">
            Learn essential emotional intelligence skills through daily practice.
          </p>
        </div>

        {userData?.subscriptionStatus === 'free' && (
          <div className="mb-6">
            <PremiumFeatureNotice />
          </div>
        )}

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-lg mb-6 border border-red-100 dark:border-red-800 theme-transition">
            <p>{error}</p>
            <Button onClick={handleRefresh} className="mt-2 bg-red-600 hover:bg-red-700 text-white">
              Try Again
            </Button>
          </div>
        )}

        {showFixLesson5Button && (
          <></>
        )}

        <div className="flex flex-col gap-4">
          <div className="mt-4 mb-2 text-sm font-medium text-gray-600 dark:text-gray-400 theme-transition">
            Complete lessons to unlock the next one
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4">
              {[1, 2, 3].map(i => (
                <Card key={i} className="h-24 animate-pulse bg-gray-100 dark:bg-gray-800 theme-transition">
                  <div></div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {lessons.map((lesson: any) => {
                const isUnlocked = isLessonUnlocked(lesson.id);
                const isCompleted = isLessonCompleted(lesson.id);
                const completionDate = getLessonCompletionDate(lesson.id);
                
                return (
                  <DebugWrapper key={lesson.id} componentName={`LessonCard-${lesson.id}`}>
                    {isUnlocked ? (
                      <Link 
                        href={`/lessons/${lesson.id}`}
                        data-testid={`lesson-link-${lesson.id}`}
                        onClick={(e) => handleLessonClick(lesson.id, isUnlocked, e)}
                      >
                        <Card 
                          className="hover:border-purple-200 dark:hover:border-purple-700 transition-colors"
                          data-testid={lesson.id === 5 ? "lesson-5-container" : undefined}
                        >
                          <SafeLessonContent 
                            lesson={lesson} 
                            completionDate={completionDate} 
                            showLock={false}
                          />
                        </Card>
                      </Link>
                    ) : (
                      <Card 
                        className="opacity-90 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 theme-transition"
                        data-testid={lesson.id === 5 ? "lesson-5-container" : undefined}
                      >
                        <SafeLessonContent 
                          lesson={lesson} 
                          completionDate={null} 
                          showLock={true}
                        />
                      </Card>
                    )}
                  </DebugWrapper>
                );
              })}
            </div>
          )}
        </div>
      </div>
      
      {/* Tour for onboarding */}
      {currentTourId === TOUR_IDS.LESSONS && (
        <Tour steps={lessonsTour} run={true} />
      )}

      {/* Upgrade Prompt Modal */}
      {showUpgradePrompt && (
        <UpgradePrompt onClose={() => setShowUpgradePrompt(false)} />
      )}
    </Layout>
  );
}







