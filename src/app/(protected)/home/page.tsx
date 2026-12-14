'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/layout/Layout';
import CurrentVibe from '@/components/CurrentVibe';
import EmotionJourney from '@/components/home/EmotionJourney';
import LoadingHeart from '@/components/ui/LoadingHeart';
import Badges from '@/components/home/Badges';
import ActivityCalendar from '@/components/home/ActivityCalendar';
import { Tour } from '@/components/onboarding/Tour';
import { useOnboarding } from '@/context/OnboardingContext';
import { TOUR_IDS, welcomeTour } from '@/components/onboarding/tours';
import logger from '@/utils/logger';
import { useRouter } from 'next/navigation';
import SignInPrompt from '@/components/auth/SignInPrompt';
import NotificationOnboarding from '@/components/home/NotificationOnboarding';

interface UserData {
  currentVibe?: string;
  vibeUpdatedAt?: Date;
  vibe?: { current?: string };
}

/**
 * Home page component with enhanced security using token-based authentication
 * 
 * [2024-04-26] Security Improvements:
 * - Added active session verification on component mount
 * - Implemented secure redirection to /signin for invalid sessions
 * - Improved error handling with proper logging
 * - Removed in-page sign-in prompt in favor of full page redirection
 * - Using token-based authentication instead of cookies
 * 
 * [2025-01-XX] Notification Features:
 * - Added auto-initialization of push notifications for new users
 * - Helps users build consistent emotional awareness habits
 * 
 * @returns The home page component
 */
export default function HomePage() {
  const { user, loading: authLoading, logout, getAuthToken } = useAuth();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { currentTourId, hasCompletedCurrentPageTour, startTour } = useOnboarding();



  // Clear any persisting auth loading overlay when this component mounts
  useEffect(() => {
    // Clear any auth loading overlay once we successfully reach the home page
    if (typeof window !== 'undefined') {
      // Use a small delay to ensure a smooth transition
      const timer = setTimeout(() => {
        // Hide the loading overlay
        window.dispatchEvent(new Event('auth:loading:hide'));
        
        // Also clear localStorage state
        try {
          localStorage.removeItem('auth_loading_state');
        } catch (e) {
          // Ignore localStorage errors
        }
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, []);

  // Initialize tour if needed
  useEffect(() => {
    if (!hasCompletedCurrentPageTour && !currentTourId) {
      startTour(TOUR_IDS.WELCOME);
    }
  }, [hasCompletedCurrentPageTour, currentTourId, startTour]);

  // Verify session first
  useEffect(() => {
    const verifySession = async () => {
      if (!user) {
        router.replace('/signin');
        return;
      }

      try {
        const token = await getAuthToken();
        if (!token) {
          throw new Error('No authentication token available');
        }

        const response = await fetch('/api/auth/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'x-auth-flow': 'true'
          }
        });

        if (!response.ok) {
          // Session is invalid, logout and redirect
          await logout();
          router.replace('/signin');
          return;
        }
      } catch (error) {
        logger.error('Session verification failed:', error);
        await logout();
        router.replace('/signin');
      }
    };

    if (!authLoading) {
      verifySession();
    }
  }, [user, authLoading, router, logout, getAuthToken]);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user || authLoading) {
        setLoading(false);
        return;
      }

      try {
        const token = await getAuthToken();
        logger.debug('Fetching user data from API');
        const response = await fetch('/api/user/data', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'x-auth-flow': 'true'
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch user data');
        }

        const { userData } = await response.json();
        setUserData(userData);
        logger.debug('User data fetched successfully');
      } catch (error) {
        logger.error('Error fetching user data:', error);
        // If we get a 401, session is invalid
        if (error instanceof Error && error.message.includes('401')) {
          await logout();
          router.replace('/signin');
          return;
        }
        setUserData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [user, authLoading, logout, router, getAuthToken]);

  // Show loading state
  if (authLoading || loading) {
    return (
      <Layout title="Home">
        <LoadingHeart />
      </Layout>
    );
  }

  // If no user, show sign in prompt
  if (!user) {
    return (
      <Layout title="Home">
        <SignInPrompt />
      </Layout>
    );
  }

  return (
    <Layout title="Home">
      <div className="w-full mx-auto">
        <CurrentVibe userData={userData} />
        <div className="mt-6">
          <NotificationOnboarding />
        </div>
        <div className="mt-8">
          <EmotionJourney />
        </div>
        <div className="mt-8">
          <ActivityCalendar />
        </div>
        <div className="mt-8">
          <Badges />
        </div>
      </div>
      {currentTourId === TOUR_IDS.WELCOME && (
        <Tour
          steps={welcomeTour.steps}
          run={true}
          continuous={true}
          showSkipButton={true}
          tourId={TOUR_IDS.WELCOME}
        />
      )}
    </Layout>
  );
} 