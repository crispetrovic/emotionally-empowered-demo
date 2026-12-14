'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import ChallengeCompletion from '@/components/lessons/ChallengeCompletion';
import { textToJsx, challengeToJsx } from '@/utils/textToJsx';
import Button from '@/components/ui/Button';
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import PremiumFeatureNotice from '@/components/ui/PremiumFeatureNotice';
import UpgradePrompt from '@/components/subscription/UpgradePrompt';

interface Lesson {
  id: number;
  title: string;
  description: string;
  content: string;
  challenge: string;
  showChallengeTimer: boolean;
}

interface UserData {
  subscriptionStatus: string;
}

const LessonPage = () => {
  const params = useParams();
  const { user, loading: authLoading } = useAuth();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lessonData, setLessonData] = useState<Lesson | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const router = useRouter();
  const [showScrollToTop, setShowScrollToTop] = useState(false);

  const lessonId = params?.id ? Number(params.id) : 1;

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      try {
        setLoading(true);
        const token = await user.getIdToken();

        // Fetch user data
        const userResponse = await fetch('/api/user/data', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!userResponse.ok) {
          throw new Error('Failed to fetch user data');
        }

        const userData = await userResponse.json();
        setUserData(userData.userData);

        // Fetch lesson data
        const lessonResponse = await fetch(`/api/lessons/${lessonId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!lessonResponse.ok) {
          throw new Error('Failed to fetch lesson data');
        }

        const lessonData = await lessonResponse.json();
        setLessonData(lessonData.lesson);
      } catch (error) {
        console.error('Error fetching data:', error);
        setError('Failed to load lesson data');
      } finally {
        setLoading(false);
      }
    };

    if (user && !authLoading) {
      fetchData();
    }
  }, [user, authLoading, lessonId]);

  useEffect(() => {
    // Check if this is any lesson beyond lesson 1 and user has no subscription
    if (lessonId > 1 && userData?.subscriptionStatus === 'free') {
      console.log(`User attempting to access lesson ${lessonId} without subscription`);
      setShowUpgradePrompt(true);
    }
  }, [lessonId, userData]);

  useEffect(() => {
    // Removed scroll-to-top button logic (2024-06-09)
  }, []);

  if (loading || authLoading) {
    return (
      <Layout title="Loading..." showBack showNavigation>
        <div className="flex justify-center items-center min-h-[60vh]">
          <LoadingSpinner size="lg" />
        </div>
      </Layout>
    );
  }

  if (error || !lessonData) {
    return (
      <Layout title="Lesson Not Found" showBack showNavigation>
        <div className="text-center py-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Lesson Not Found
          </h2>
          <p className="text-gray-600 mb-8">
            The lesson you're looking for doesn't exist.
          </p>
          <Link href="/lessons">
            <Button>
              Return to Lessons
            </Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const shouldShowTimer = lessonId === 1 || lessonData.showChallengeTimer;

  return (
    <Layout 
      title={lessonData.title} 
      showBack 
      showNavigation
    >
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Link 
            href="/lessons"
            className="text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 flex items-center gap-1 mb-4 theme-transition"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Back to Lessons</span>
          </Link>
          
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4 theme-transition">
            {lessonData.title}
          </h1>
          
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 theme-transition">
            {lessonData.description}
          </p>
        </div>

        {userData?.subscriptionStatus === 'free' ? (
          <PremiumFeatureNotice />
        ) : (
          <>
            <div className="prose dark:prose-invert max-w-none mb-12 theme-transition">
              {textToJsx(lessonData.content)}
            </div>

            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-6 border border-purple-200 dark:border-purple-700 mb-8 theme-transition">
              <h2 className="text-xl font-semibold text-purple-900 dark:text-purple-300 mb-4 theme-transition">
                Today's Challenge
              </h2>
              <div className="prose dark:prose-invert max-w-none text-purple-800 dark:text-purple-300 theme-transition">
                {challengeToJsx(lessonData.challenge)}
              </div>
            </div>

            <ChallengeCompletion
              lessonId={lessonId}
              showTimer={shouldShowTimer}
              timerMinutes={lessonId === 2 ? 20 : 10}
            />
          </>
        )}

        {/* Upgrade Prompt Modal */}
        {showUpgradePrompt && (
          <UpgradePrompt onClose={() => {
            setShowUpgradePrompt(false);
            // Navigate back to lessons list when closed
            router.push('/lessons');
          }} />
        )}
      </div>
    </Layout>
  );
};

export default LessonPage; 