'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Image from 'next/image';
import Link from 'next/link';
import LoadingHeart from '@/components/ui/LoadingHeart';
import { signInWithCustomToken, onAuthStateChanged, User, getAuth, signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import resetFirebaseAuth from './resetFirebaseAuth';
import logo from '../../../public/images/logo.svg';
import Button from '@/components/ui/Button';
import type { ComponentType } from 'react';
import type { ReactNode } from 'react';
import { isMobilePlatform } from '@/lib/utils/deviceDetection';
import { isSignInHandoffActive } from '@/lib/auth/signInHandoff';
// [2025-01-05] Removed backend auth diagnostics import

// Type the icons to prevent TypeScript errors
const EyeIcon = FaEye as ComponentType<{ size?: number }>;
const EyeSlashIcon = FaEyeSlash as ComponentType<{ size?: number }>;

export default function SignInPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, signInWithGoogle, signInWithEmailAndPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLogging, setIsLogging] = useState(false);
  const [error, setError] = useState<ReactNode>('');
  const [authInProgress, setAuthInProgress] = useState<string | null>(null);
  const [sessionCheckAttempted, setSessionCheckAttempted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Set isMobile state and remove dark mode on mount
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    setIsMobile(isMobilePlatform());
    
    // Clear any auth loading overlay when signin page mounts
    if (typeof window !== 'undefined') {
      // Hide any loading overlay, unless the Google sign-in handoff is still finishing
      if (!isSignInHandoffActive()) {
        window.dispatchEvent(new Event('auth:loading:hide'));

        // Remove from localStorage too
        try {
          localStorage.removeItem('auth_loading_state');
        } catch (e) {
          // Ignore localStorage errors
        }
      }
      
      // Handle special parameters from logout processes
      
      // Handle standard reset parameter
      if (searchParams?.has('reset')) {
    // [2025-01-05] Removed backend auth diagnostics call
// Try to reset Firebase auth
        resetFirebaseAuth().then(success => {
    // [2025-01-05] Removed backend auth diagnostics call
});
        
        // Clear known localStorage and sessionStorage items
        const storageItems = [
          'auth_state',
          'auth_token',
          'auth_refresh_token',
          'auth_provider',
          'auth_loading_state',
          'firebase:host:emotionally-empowered.firebaseapp.com',
          'firebase:authUser:AIzaSyDgDUu1PRXDA80wjlBwzNA8-HNnefxNnlM:[DEFAULT]'
        ];
        
        storageItems.forEach(item => {
          try { localStorage.removeItem(item); } catch(e) {}
          try { sessionStorage.removeItem(item); } catch(e) {}
        });
      }
      
      // Handle nuclear option (complete storage wipe)
      if (searchParams?.has('nuked')) {
    // [2025-01-05] Removed backend auth diagnostics call
// Force a complete client-side refresh to ensure clean state
        setTimeout(() => {
          // Show a message before redirecting
          setError('You have been successfully signed out.');
          
          // Clear URL parameters after a delay
          setTimeout(() => {
            router.replace('/signin');
          }, 2000);
        }, 100);
      }
      
      // Handle forced logout from our new API
      if (searchParams?.has('forced_logout')) {
    // [2025-01-05] Removed backend auth diagnostics call
// Force clean any Firebase auth state
        resetFirebaseAuth().then(success => {
    // [2025-01-05] Removed backend auth diagnostics call
});
        
        // Set a success message
        setError('You have been successfully signed out.');
        
        // Replace the URL to clean parameters after a short delay
        setTimeout(() => {
          router.replace('/signin');
        }, 3000);
      }
      
      // Handle error during logout
      if (searchParams?.has('logout_error')) {
    // [2025-01-05] Removed backend auth diagnostics call
// Force clean any Firebase auth state
        resetFirebaseAuth();
        
        // Set an error message
        setError('There was an issue during sign-out, but you have been signed out successfully.');
        
        // Replace the URL to clean parameters
        setTimeout(() => {
          router.replace('/signin');
        }, 3000);
      }
    }
    // [2025-01-05] Removed backend auth diagnostics call
// Log device detection - only once on page load
    // [2025-01-05] Removed auth diagnostics call
// Check for auth-related URL parameters
    if (searchParams?.has('error')) {
      let errorMessage = 'Unknown error occurred';
      const errorType = searchParams?.get('error');
    // [2025-01-05] Removed backend auth diagnostics call
switch (errorType) {
        case 'session_creation_failed':
          errorMessage = 'Authentication session could not be created. Please try again.';
          break;
        case 'invalid_session':
          errorMessage = 'Your session has expired. Please sign in again.';
          break;
        default:
          errorMessage = `Authentication error: ${errorType || 'unknown'}`;
      }
      
      setError(errorMessage);
    }
  }, [searchParams, user, loading, router]);

  // Redirect to home if already authenticated
  useEffect(() => {
    if (!loading && user) {
      // Only log once when redirecting
    // [2025-01-05] Removed backend auth diagnostics call
router.push('/home');
    }
  }, [user, loading, router]);

    // If the session handoff fails, don't leave the overlay covering the error
  useEffect(() => {
    if (sessionCheckAttempted || error) {
      window.dispatchEvent(new Event('auth:loading:hide'));
      try {
        localStorage.removeItem('auth_loading_state');
      } catch (e) {
        // Ignore localStorage errors
      }
    }
  }, [sessionCheckAttempted, error]);

  // Check for session cookie (for universal auth)
  useEffect(() => {
    // Only run if not authenticated, not loading, not already attempted, and not in progress
    if (user || loading || authInProgress || sessionCheckAttempted) return;

    const timeoutId = setTimeout(() => {
      // Check for cookie-based session
      const checkSessionCookie = async () => {
        try {
          setAuthInProgress('Checking session...');
          console.log('[AUTH] SignIn - Checking session cookie');
          const fetchStartTime = Date.now();
          const response = await fetch('/api/auth/session', {
            headers: { 'x-auth-flow': 'true' }
          });
          const fetchTime = Date.now() - fetchStartTime;
          console.log(`[AUTH] SignIn - Session check took ${fetchTime}ms`);

          let data: any = {};
          try {
            data = await response.json();
          } catch (jsonErr) {
            // If response is not JSON, treat as error
            setError('Session authentication failed. Please try again.');
            setAuthInProgress(null);
            setSessionCheckAttempted(true);
            return;
          }

          // [2024-06-XX] Only show error for true session/auth problems, not for normal unauthenticated state
          // Reference: See project_config.md (Authentication & Session Management)
          if (!response.ok) {
            if (data?.error === 'No session cookie') {
              // No session is normal for unauthenticated users; do not show error
              setAuthInProgress(null);
              setSessionCheckAttempted(true);
              return;
            }
            // For other errors, show error
            setError('Session authentication failed. Please try again.');
            setAuthInProgress(null);
            setSessionCheckAttempted(true);
            return;
          }

          if (!data.success) {
            if (data?.error === 'No session cookie') {
              setAuthInProgress(null);
              setSessionCheckAttempted(true);
              return;
            }
            setError('Session authentication failed. Please try again.');
            setAuthInProgress(null);
            setSessionCheckAttempted(true);
            return;
          }

          console.log('[AUTH] SignIn - Valid session found, token available');
          setAuthInProgress('Signing in with session...');
          // Sign in with the token
          try {
            await signInWithCustomToken(auth, data.token);
            console.log('[AUTH] SignIn - Session login successful');
            // Navigation to /home happens once AuthContext has set the user (see the
            // "Redirect to home if already authenticated" effect). Pushing here sent
            // the user to /home before AuthContext had a user, and the protected
            // layout bounced them back to /signin.
          } catch (signInError) {
            console.error('[AUTH] SignIn - Error signing in with session token:', signInError);
            setError('Session authentication failed. Please try again.');
            setIsLogging(false);
            setAuthInProgress(null);
          }
        } catch (sessionError) {
          // Only show error for true network/server errors
          setError('Session authentication failed. Please try again.');
          setAuthInProgress(null);
          setSessionCheckAttempted(true);
        }
      };
      
      // Check for session-based auth
      checkSessionCookie();
    }, 0); 
    
    // Clean up the timeout if the component unmounts
    return () => clearTimeout(timeoutId);
  }, [user, loading, sessionCheckAttempted, isMobile, router]);

  const validateForm = () => {
    if (!email.trim()) {
      setError('Email is required');
      return false;
    }
    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return false;
    }
    if (!password) {
      setError('Password is required');
      return false;
    }
    return true;
  };

  const handleEmailSignIn = async () => {
    setError('');
    
    if (!validateForm()) {
      return;
    }
    
    // Prevent duplicate submissions
    if (isLogging) {
      console.log('Sign-in already in progress, ignoring duplicate click');
      return;
    }
    
    // Log email sign-in attempt
    await
    // [2025-01-05] Removed auth diagnostics call
setIsLogging(true);
    try {
      await signInWithEmailAndPassword(email, password);
      // The redirect will be handled in the AuthContext
    } catch (error: any) {
      console.error("Sign-in error:", error);
      
      // Clear the loading state
      setIsLogging(false);
      
      // Provide appropriate error message based on the error code
      if (
        error.code === 'auth/user-not-found' ||
        error.code === 'auth/invalid-credential' ||
        error.code === 'auth/wrong-password'
      ) {
        setError(
          <>
            The email or password you entered is incorrect, or the account does not exist.{' '}
            <Link href="/forgot-password" className="text-purple-700 underline">Reset your password</Link> or{' '}
            <Link href="/signup" className="text-purple-700 underline">sign up for a new account</Link>.
          </>
        );
      } else if (error.code === 'auth/too-many-requests') {
        setError('Too many failed login attempts. Please try again later or reset your password.');
      } else if (error.message && error.message.includes('session setup failed')) {
        setError('Authentication succeeded but we had trouble setting up your session. Please try again.');
      } else {
        setError(error.message || 'An error occurred during sign-in');
      }
    }
  };

  // Handle Google sign in
  const handleGoogleSignIn = async () => {
    setError('');
    setIsLogging(true);
    try {
      console.log('[AUTH] Starting Google sign-in');
      
      await signInWithGoogle();
    } catch (err: any) {
      console.error('[AUTH] Google sign-in error:', err.message);
      
      setError(err.message || 'Failed to sign in with Google');
      setIsLogging(false);
    }
  };

  // Handle Enter key press for form submission
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleEmailSignIn();
    }
  };

  // Toggle password visibility
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const isLogoutLanding = Boolean(
    searchParams?.has('enhanced_logout') ||
    searchParams?.has('forced_logout') ||
    searchParams?.has('nuked') ||
    searchParams?.has('reset') ||
    searchParams?.has('logout_error')
  );

  if ((loading && !isLogoutLanding) || isLogging) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingHeart message={authInProgress || "Loading..."} />
      </div>
    );
  }

  // Only show sign in UI if we're certain there's no session
  return (
    <div className="min-h-screen flex flex-col items-center justify-start px-4 pt-12" style={{ background: 'linear-gradient(to bottom, white, rgba(236, 210, 250, 1))' }}>
      <div className="max-w-md w-full space-y-4 text-center" style={{ transform: 'translateY(-20px)' }}>
        <div className="flex flex-col items-center">
          <img 
            src="/images/ee-logo.svg" 
            alt="Emotionally Empowered Logo" 
            width={140} 
            height={140}
            className=""
          />
          <h1 className="text-2xl font-semibold text-gray-900 -mt-3">
            Welcome to Emotionally Empowered
          </h1>
          <p className="text-gray-600 mt-1">
            Please sign in to track and view your emotional journey
          </p>
        </div>

        {error && (
          <div
            className={`$ {
              error === 'You have been successfully signed out.'
                ? 'bg-green-100 border-green-400 text-green-700'
                : 'bg-red-100 border-red-400 text-red-700'
            } px-4 py-3 rounded relative mb-4`}
            role="alert"
          >
            {/* Show sign-out message in green, all other errors in red [2024-06-XX] */}
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={handleKeyDown}
          className="mb-4 p-2 border border-gray-300 rounded w-full text-black bg-white"
          required
        />
        <div className="relative mb-4 flex items-center">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={handleKeyDown}
            className="p-2 border border-gray-300 rounded w-full text-black bg-white"
            required
          />
          <button
            type="button"
            onClick={togglePasswordVisibility}
            className="ml-2 flex items-center text-gray-600 hover:text-purple-600"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
          </button>
        </div>
        <button
          onClick={handleEmailSignIn}
          disabled={isLogging}
          className={`w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-white ${
            isLogging ? 'bg-purple-400' : 'bg-purple-600 hover:bg-purple-700'
          } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors mb-4`}
        >
          {isLogging ? 'Signing in...' : 'Sign in with Email'}
        </button>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-gray-500">Or</span>
          </div>
        </div>

        <button
          onClick={handleGoogleSignIn}
          disabled={isLogging}
          className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors mb-4"
        >
          <img 
            src="/google-icon.svg" 
            alt="Google" 
            className="w-5 h-5 mr-2"
          />
          Sign in with Google
        </button>

        <p className="text-gray-600 mt-4">
          <Link href="/forgot-password" className="text-purple-700">Forgot your password?</Link>
        </p>
        <p className="text-gray-600 mt-2">
          Don't have an account? <Link href="/signup" className="text-purple-700">Sign up</Link>
        </p>
      </div>
    </div>
  );
} 