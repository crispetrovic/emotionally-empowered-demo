'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { collection, doc, getDoc, setDoc } from 'firebase/firestore';
import CountdownTimer from '@/components/ui/CountdownTimer';
import CompletedChallenge from '@/components/ui/CompletedChallenge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import CompletionCircles from '@/components/ui/CompletionCircles';
import Button from '@/components/ui/Button';
import { useRouter } from 'next/navigation';

// Safe router hook that works in tests
const useSafeRouter = () => {
  try {
    return useRouter();
  } catch (e) {
    // Return a mock router for tests
    return {
      push: (url: string) => console.log('Mock navigation to', url),
      back: () => console.log('Mock navigation back'),
      forward: () => console.log('Mock navigation forward'),
    };
  }
};

interface ChallengeCompletionProps {
  lessonId: number;
  timerMinutes?: number;
  onComplete?: () => void;
  isCompletedToday?: boolean;
  showTimer?: boolean;
}

interface CompletionRecord {
  completedAt: string;
  lessonId: string;
  userId: string;
}

interface Entry {
  id: string;
  userId: string;
  timestamp: string;
  date: string;
}

const ChallengeCompletion: React.FC<ChallengeCompletionProps> = ({ 
  lessonId, 
  timerMinutes = 10,
  onComplete,
  isCompletedToday: propIsCompletedToday,
  showTimer = false
}) => {
  // TODO: Clean up
  console.log('[ChallengeCompletion] COMPONENT RENDER', { lessonId });
  const { user, isAuthInitialized } = useAuth();
  const [isDataFetched, setIsDataFetched] = useState(false);
  const [isCompletedToday, setIsCompletedToday] = useState(propIsCompletedToday || false);
  const [completionData, setCompletionData] = useState<CompletionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [completionMessage, setCompletionMessage] = useState<string | null>(null);
  const [lastFetchTime, setLastFetchTime] = useState(Date.now());
  const [uniqueCompletions, setUniqueCompletions] = useState(0);
  const [isLessonFullyCompleted, setIsLessonFullyCompleted] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [entriesByDate, setEntriesByDate] = useState<Record<string, number>>({});
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userTimezone, setUserTimezone] = useState<string | null>(null);
  const router = useSafeRouter();

  // Function to check if a date is today
  const isToday = (dateString: string) => {
    const today = new Date().toISOString().split('T')[0];
    return dateString.split('T')[0] === today;
  };

  // Function to count actual completions
  const getCompletionCount = (completions: CompletionRecord[]) => {
    const uniqueDays = new Set(
      completions
        .filter(c => typeof c.completedAt === 'string')
        .map(c => c.completedAt.split('T')[0])
    );
    return uniqueDays.size;
  };

  // Function to check if lesson is fully completed
  const isLessonCompleted = (completions: CompletionRecord[]) => {
    // For lessons 1 and 2, require 7 unique days
    if (lessonId === 1 || lessonId === 2) {
      return getCompletionCount(completions) >= 7;
    }
    // For lesson 3, consider it completed if there's at least one completion
    if (lessonId === 3) {
      return completions.length > 0;
    }
    // For lesson 4, check unique entry dates against completion requirement - must have exactly 7 days
    if (lessonId === 4) {
      const uniqueDaysCount = Object.keys(entriesByDate).length;
      console.log(`Lesson 4 completion check: ${uniqueDaysCount} days with entries (need 7)`);
      return uniqueDaysCount >= 7;
    }
    // For lesson 5, check unique entry dates against completion requirement - must have exactly 7 days
    if (lessonId === 5) {
      const uniqueDaysCount = Object.keys(entriesByDate).length;
      console.log(`Lesson 5 completion check: ${uniqueDaysCount} days with entries (need 7)`);
      return uniqueDaysCount >= 7;
    }
    // Default case
    return getCompletionCount(completions) >= 7;
  };

  // Reset data and force refresh when lessonId changes
  useEffect(() => {
    setCompletionData([]);
    setLastFetchTime(Date.now());
  }, [lessonId]);

  // Fetch user timezone
  useEffect(() => {
    const fetchTimezone = () => {
      const storedTimezone = localStorage.getItem('userTimezone');
      if (storedTimezone) {
        setUserTimezone(storedTimezone);
      } else {
        const systemTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        setUserTimezone(systemTimezone);
      }
    };
    fetchTimezone();
  }, []);

  // Add a new useEffect to update isCompletedToday when prop changes
  useEffect(() => {
    setIsCompletedToday(propIsCompletedToday || false);
  }, [propIsCompletedToday]);

  // Consolidate data fetching into a single effect
  useEffect(() => {
    // TODO: Clean up
    console.log('[ChallengeCompletion] useEffect triggered', { user, isAuthInitialized, lessonId });
    const fetchData = async () => {
      // TODO: Clean up
      if (!user || !isAuthInitialized) {
        console.log('[ChallengeCompletion] Early return: user or isAuthInitialized not set', { user, isAuthInitialized });
        setIsDataFetched(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        console.log(`Fetching data for lesson ${lessonId}`);

        // First get completion data
        const userChallengesRef = doc(db, 'userChallenges', user.uid);
        const docSnap = await getDoc(userChallengesRef);
        let completions = [];
        
        if (docSnap.exists()) {
          const userData = docSnap.data();
          completions = userData.completions || [];
        }

        // Filter for this lesson's completions
        const lessonCompletions = completions.filter(
          (c: CompletionRecord) => String(c.lessonId) === String(lessonId)
        );

        console.log('Filtered completions for lesson:', lessonId, lessonCompletions);
        setCompletionData(lessonCompletions);

        // Handle lessons 1-3
        if (lessonId <= 3) {
          const hasCompletionToday = lessonCompletions.some((c: CompletionRecord) => isToday(c.completedAt));
          setIsCompletedToday(hasCompletionToday);
          
          if (lessonId === 3) {
            const isCompleted = lessonCompletions.length > 0;
            setIsLessonFullyCompleted(isCompleted);
            setCompletionMessage(isCompleted 
              ? '🎉 Challenge completed! Lesson 4 is now unlocked.'
              : 'Complete this challenge to unlock Lesson 4');
          } else {
            // For lessons 1 and 2
            const uniqueCount = getCompletionCount(lessonCompletions);
            setUniqueCompletions(uniqueCount);
            const fullyCompleted = uniqueCount >= 7;
            setIsLessonFullyCompleted(fullyCompleted);
            
            if (fullyCompleted) {
              setCompletionMessage(lessonId === 2 
                ? '🎉 Challenge completed! Lesson 3 is now unlocked.'
                : '🎉 Challenge completed!');
            } else {
              setCompletionMessage(`${uniqueCount}/7 days completed`);
            }
          }
          return;
        }

        // For lessons 4 and 5, fetch and process entries
        if (lessonId === 4 || lessonId === 5) {
          // Read entryDates from completion records
          let entryDates: string[] = [];
          if (docSnap.exists()) {
            const userData = docSnap.data();
            console.log('[ChallengeCompletion] Firestore userData:', userData);
            
            // Get entry dates from the completion record
            const lessonCompletion = userData.completions?.find(
              (c: any) => String(c.lessonId) === String(lessonId)
            );
            
            if (lessonCompletion?.entryDates) {
              entryDates = Array.isArray(lessonCompletion.entryDates) 
                ? lessonCompletion.entryDates 
                : [];
              console.log(`[ChallengeCompletion] Found entryDates for lesson ${lessonId}:`, entryDates);
            } else {
              console.log(`[ChallengeCompletion] No entryDates found for lesson ${lessonId}`);
            }
          } else {
            console.log('[ChallengeCompletion] docSnap does not exist');
          }
          
          // Group entries by date
          const entryCounts: Record<string, number> = {};
          entryDates.forEach(dateStr => {
            if (dateStr) {
              entryCounts[dateStr] = 1;
            }
          });
          setEntriesByDate(entryCounts);
          console.log(`[ChallengeCompletion] entriesByDate for lesson ${lessonId}:`, entryCounts);
          
          // Check completion criteria
          const uniqueDaysCount = Object.keys(entryCounts).length;
          console.log(`Lesson ${lessonId} entries: Found ${uniqueDaysCount} days with entries out of 7 required`);
          
          const isCompleted = uniqueDaysCount >= 7;
          
          // If we have enough entries but no completion record, create one
          if (isCompleted && lessonCompletions.length === 0) {
            console.log(`Lesson ${lessonId} criteria met - creating completion record`);
            const success = await createCompletionRecord(lessonId);
            
            if (success) {
              // Refresh completion data
              const updatedDocSnap = await getDoc(userChallengesRef);
              if (updatedDocSnap.exists()) {
                const updatedCompletions = (updatedDocSnap.data()?.completions || [])
                  .filter((c: CompletionRecord) => String(c.lessonId) === String(lessonId));
                setCompletionData(updatedCompletions);
              }
            }
          }
          
          setIsLessonFullyCompleted(isCompleted);
          if (isCompleted) {
            setCompletionMessage(lessonId === 4 
              ? '🎉 Challenge completed! Lesson 5 is now unlocked.'
              : '🎉 Challenge completed!');
          } else {
            setCompletionMessage(`${uniqueDaysCount}/7 days completed`);
          }
        }
      } catch (error) {
        console.error('Error fetching completion data:', error);
        setError('Error loading data');
      } finally {
        setIsDataFetched(true);
        setLoading(false);
      }
    };

    fetchData();
  }, [user, lessonId, isAuthInitialized, lastFetchTime]);

  const markAsCompleted = async () => {
    if (!user) return;

    const newCompletion = {
      completedAt: new Date().toISOString(),
      lessonId: lessonId.toString(),
      userId: user.uid
    };

    try {
      const userChallengesRef = doc(db, 'userChallenges', user.uid);
      const docSnap = await getDoc(userChallengesRef);
      
      let updatedCompletions = [newCompletion];
      
      if (docSnap.exists()) {
        const userData = docSnap.data();
        if (userData.completions) {
          updatedCompletions = [...userData.completions, newCompletion];
        }
      }

      await setDoc(userChallengesRef, { 
        completions: updatedCompletions,
        latestCompletions: {
          [lessonId]: newCompletion
        },
        updatedAt: new Date().toISOString()
      }, { merge: true });

      // Force a refresh of completion data after update
      setLastFetchTime(Date.now());
      setIsCompletedToday(true);
      
      if (onComplete) {
        onComplete();
      }
    } catch (error) {
      console.error('Error marking challenge as completed:', error);
    }
  };

  const handleGoToLesson = (nextLesson: number) => {
    router.push(`/lessons/${nextLesson}`);
  };

  const handleTimerStart = () => {
    console.log('Timer started');
  };

  const handleTimerComplete = async () => {
    console.log('Timer completed');
    await markAsCompleted();
  };

  // Ensure the timer is not shown for lesson 5
  const shouldShowTimer = () => {
    if (lessonId === 5) return false;
    return showTimer && isDataFetched && !isCompletedToday;
  };

  // Update wording to match lesson 4
  const challengeMessage = lessonId === 5 ? 'Create journal entries on 7 different days to complete this challenge.' : 'Take a minute to center yourself before starting the timer.';

  // Ensure dates are only shown after the challenge is completed
  const showDates = isLessonFullyCompleted && lessonId === 5;

  // Define uniqueDaysCount for lesson 5
  const uniqueDaysCount = Object.keys(entriesByDate).length;

  // Add a button to create a journal entry for lesson 5
  useEffect(() => {
    if (lessonId === 5) {
      const isCompleted = uniqueDaysCount >= 7;
      if (isLessonFullyCompleted !== isCompleted) {
        setIsLessonFullyCompleted(isCompleted);
      }
    }
  }, [lessonId, uniqueDaysCount, isLessonFullyCompleted]);

  // Add this after the useEffect for lesson 5
  useEffect(() => {
    if (lessonId === 4) {
      const isCompleted = Object.keys(entriesByDate).length >= 7;
      if (isLessonFullyCompleted !== isCompleted) {
        setIsLessonFullyCompleted(isCompleted);
      }
    }
  }, [lessonId, entriesByDate, isLessonFullyCompleted]);

  // Function to create completion record
  const createCompletionRecord = async (lessonNumber: number) => {
    if (!user) return;
    
    try {
      // For lessons 4 and 5, we need to include the entry date
      // [2025-01-14] Use timezone-aware date calculation for lesson 4 & 5 completion tracking
      const userTimezone = localStorage.getItem('userTimezone') || 
        Intl.DateTimeFormat().resolvedOptions().timeZone;
      const today = (() => {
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
      const body: any = {
        lessonId: lessonNumber,
        completionType: 'entry_based'
      };

      // Add entry date for lessons 4 and 5
      if (lessonNumber === 4 || lessonNumber === 5) {
        body.entryDate = today;
      }

      const response = await fetch('/api/lessons/completion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await user.getIdToken()}`
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        throw new Error('Failed to create completion record');
      }

      console.log(`Created completion record for lesson ${lessonNumber}`);
      return true;
    } catch (error) {
      console.error(`Error creating completion record for lesson ${lessonNumber}:`, error);
      return false;
    }
  };

  // If we have an error and no data, show an error message
  if (error && !completionData.length && isDataFetched) {
    return (
      <div className="p-4 my-6 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-lg theme-transition">
        <p className="text-red-800 dark:text-red-400 font-medium theme-transition">{error}</p>
        <Button onClick={() => setLastFetchTime(Date.now())} className="mt-2">
          Try Again
        </Button>
      </div>
    );
  }

  if (lessonId === 4 || lessonId === 5) {
    console.log('[ChallengeCompletion] Passing entriesByDate to CompletionCircles:', entriesByDate);
  }

  return (
    <div className="relative">
      {isLessonFullyCompleted && (
        <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-1 rounded">
          Completed
        </div>
      )}
      
      <div className="bg-white dark:bg-dark-card shadow-sm dark:shadow-md p-6 rounded-lg border border-gray-100 dark:border-gray-800 theme-transition">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 theme-transition">Challenge Completion</h3>
        
        {!isDataFetched ? (
          <div className="flex justify-center items-center py-4">
            <LoadingSpinner />
          </div>
        ) : isCompletedToday ? (
          <CompletedChallenge message="Great job! You've completed today's challenge." />
        ) : lessonId === 3 ? (
          // Lesson 3: One-time self-reflection completion
          isLessonFullyCompleted ? (
            <div className="mb-6 text-center">
              <div className="text-green-700 dark:text-green-400 font-semibold text-lg mb-2">
                {`🎉 Challenge completed on ${completionData[0]?.completedAt ? new Date(completionData[0].completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''}! Lesson 4 is now unlocked.`}
              </div>
            </div>
          ) : (
            <div className="mb-6 text-center">
              <Button onClick={markAsCompleted} className="px-6 py-3">
                Self-reflection complete!
              </Button>
              <p className="mt-4 text-gray-600 dark:text-gray-400 text-sm italic theme-transition">
                Click when you've completed the challenge
              </p>
            </div>
          )
        ) : (lessonId === 4 || lessonId === 5) ? (
          <div className="mb-6 text-center">
            {!isLessonFullyCompleted ? (
              <Button onClick={() => router.push('/make-entry')} className="px-6 py-3">
                Make an Entry
              </Button>
            ) : (
              <div className="text-green-700 dark:text-green-400 font-semibold text-lg mb-2">
                {`🎉 Challenge completed on ${(() => {
                  // Find the latest entry date
                  const entryDates = Object.keys(entriesByDate);
                  if (entryDates.length === 0) return '';
                  const latestDate = entryDates.sort().reverse()[0];
                  return new Date(latestDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
                })()}!`}
              </div>
            )}
          </div>
        ) : (
          <div className="mb-6 text-center">
            {shouldShowTimer() ? (
              <CountdownTimer
                initialMinutes={timerMinutes}
                onComplete={handleTimerComplete}
                onStart={handleTimerStart}
              />
            ) : (
              <>
                <Button onClick={markAsCompleted} className="px-6 py-3">
                  Mark Challenge as Complete
                </Button>
                <p className="mt-4 text-gray-600 dark:text-gray-400 text-sm italic theme-transition">
                  Click when you've completed the challenge
                </p>
              </>
            )}
          </div>
        )}
        
        {(((completionData.length > 0 && (lessonId === 1 || lessonId === 2)) || ((lessonId === 4 || lessonId === 5) && Object.keys(entriesByDate).length > 0))) && (
          <div className="border-t border-gray-100 dark:border-gray-800 mt-4 pt-4 theme-transition">
            <div className="flex justify-between items-center mb-2">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 theme-transition">Your Progress</h4>
              {completionMessage && (
                <span className="text-sm text-gray-600 dark:text-gray-400 theme-transition">{completionMessage}</span>
              )}
            </div>
            <CompletionCircles 
              completions={completionData} 
              lessonId={lessonId}
              entriesByDate={(lessonId === 4 || lessonId === 5) ? entriesByDate : undefined}
              userTimezone={userTimezone}
            />
            {(lessonId === 1 || lessonId === 2) && uniqueCompletions >= 7 && (
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 theme-transition">
                <Button 
                  onClick={() => handleGoToLesson(lessonId + 1)}
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  {lessonId === 1 ? "Go to Lesson 2" : "Go to Lesson 3"}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChallengeCompletion; 
