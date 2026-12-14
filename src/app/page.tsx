'use client';

/**
 * Root landing page that handles authentication and redirection 
 * Updated: May 16, 2025
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import LoadingHeart from '@/components/ui/LoadingHeart';
// [2025-01-05] Removed auth diagnostics import since diagnostics system was removed
import { auth } from '@/lib/firebase';
import { signInWithCustomToken } from 'firebase/auth';

// Add the authFlowLog function here
function authFlowLog(step: string, data: any = {}) {
  const emoji = {
    start: '🚀',
    success: '✅',
    error: '❌',
    cookie: '🍪',
    token: '🔑',
    user: '👤',
    redirect: '➡️',
    session: '📝'
  }[step.split('_')[0]] || '🔍';

  console.log(`\n${emoji} AUTH-FLOW-LOG [${step}]`, JSON.stringify(data, null, 2), '\n');
}

export default function Home() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [checkingSession, setCheckingSession] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  // Log initial component render
  useEffect(() => {
    authFlowLog('start_home_page', {
      hasUser: !!user,
      isLoading: loading,
      location: window.location.href
    });
  }, []);

  // Check for session cookie on initial load
  useEffect(() => {
    const checkSessionCookie = async () => {
      // Don't check for session if we already have a user
      if (user) {
        authFlowLog('user_already_authenticated', {
          uid: user.uid,
          displayName: user.displayName
        });
        return;
      }

      // Only check session if we're not already checking and auth is still loading
      if (checkingSession || !loading) return;

      setCheckingSession(true);
      authFlowLog('start_session_check', { url: window.location.href });

      try {
        // Check if we have a valid session
        const response = await fetch('/api/auth/session');
        const data = await response.json();

        if (data.success && data.token) {
          authFlowLog('session_found', {
            tokenExists: !!data.token,
            userId: data.userId
          });

          // Sign in with the token
          setSessionError(null);
          try {
            await signInWithCustomToken(auth, data.token);
            authFlowLog('success_signed_in_with_token', { userId: data.userId });
          } catch (signInError) {
            authFlowLog('error_token_signin', {
              error: String(signInError)
            });
            console.error('Error signing in with token:', signInError);
            setSessionError('Failed to authenticate with token');
          }
        } else {
          if (data.error) {
            authFlowLog('error_session_api', { error: data.error });
          } else {
            authFlowLog('no_session_found', {});
          }
          setSessionError(data.error || 'No session found');
        }
      } catch (error) {
        authFlowLog('error_session_check', { error: String(error) });
        console.error('Error checking session:', error);
        setSessionError(String(error));
      } finally {
        setCheckingSession(false);
      }
    };

    checkSessionCookie();
  }, [user, loading]);

  // Handle redirection once auth state is known
  useEffect(() => {
    // Only redirect once we know the auth state and we're not checking a session
    if (!loading && !checkingSession) {
      if (user) {
        authFlowLog('redirect_to_home', {
          userId: user.uid,
          displayName: user.displayName
        });
        // [2025-01-05] Removed auth diagnostics logging since diagnostics system was removed
        router.push('/home');
      } else {
        authFlowLog('redirect_to_signin', {
          hasSessionError: !!sessionError,
          error: sessionError
        });
        // [2025-01-05] Removed auth diagnostics logging since diagnostics system was removed
        router.push('/signin');
      }
    }
  }, [user, loading, router, checkingSession, sessionError]);

  // Show loading heart while determining auth state
  return <LoadingHeart />;
}
