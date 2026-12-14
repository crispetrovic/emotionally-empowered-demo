import { auth } from '@/lib/firebase';
import { GoogleAuthProvider, signInWithRedirect, signOut, UserCredential } from 'firebase/auth';
import logger from '@/utils/logger';

// ADDED 2024-05-16: Warning for anyone importing from this file
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  console.warn(
    '[AUTH UTILS WARNING] The auth-utils.ts file contains deprecated methods. ' +
    'If you are importing signInWithGoogle, please use the implementation from AuthContext instead. ' +
    'The client-side implementation in this file has been disabled as it causes issues on mobile devices.'
  );
}

/**
 * @deprecated - DO NOT USE DIRECTLY. Use signInWithGoogle from AuthContext instead.
 * This implementation uses client-side Firebase redirect which has issues on iOS mobile devices.
 * The AuthContext implementation uses the backend OAuth flow which works consistently
 * across all devices and browsers.
 * 
 * MODIFIED 2024-05-16: This function now throws an error to prevent accidental usage.
 * Developers MUST use the signInWithGoogle method from AuthContext.
 */
export async function signInWithGoogle(): Promise<void> {
  // [2025-01-05] Removed auth diagnostics logging since diagnostics system was removed
  // Throw an error instead of executing the old flow
  throw new Error(
    '[CRITICAL ERROR] The client-side Google sign-in flow has been disabled. ' +
    'You MUST use signInWithGoogle from AuthContext instead. ' +
    'The client-side implementation causes issues on mobile devices, especially iOS. ' +
    'The AuthContext implementation uses the backend OAuth flow which works consistently across all platforms.'
  );

  // The original implementation has been completely removed to prevent usage
}

/**
 * Signs out the current user
 * @returns A promise that resolves when sign out is complete
 */
export async function signOutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error) {
    logger.warn('Auth state mismatch: Firebase user exists but no session cookie. Forcing logout.');
    logger.error('Error signing out:', error instanceof Error ? error : new Error(String(error)));
    throw error;
  }
}

/**
 * Checks if a user is authenticated
 * @returns Boolean indicating if a user is signed in
 */
export function isAuthenticated(): boolean {
  return auth.currentUser !== null;
}

/**
 * Creates a session cookie on the server
 * @param idToken Firebase ID token
 * @returns A promise that resolves to the session cookie details
 */
export async function createSessionCookie(idToken: string): Promise<{ success: boolean }> {
  try {
    const response = await fetch('/api/auth/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idToken }),
    });

    if (!response.ok) {
      throw new Error('Failed to create session');
    }

    return await response.json();
  } catch (error) {
    logger.error('Error creating session:', error instanceof Error ? error : new Error(String(error)));
    throw error;
  }
}

/**
 * Destroys the current session
 * @returns A promise that resolves when the session is destroyed
 */
export async function destroySession(): Promise<{ success: boolean }> {
  try {
    const response = await fetch('/api/auth/session', {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Failed to destroy session');
    }

    return await response.json();
  } catch (error) {
    logger.error('Error destroying session:', error instanceof Error ? error : new Error(String(error)));
    throw error;
  }
}

/**
 * Redirects to a URL after successful authentication
 * @param url The URL to redirect to
 * 
 * MODIFIED 2024-05-16: Added mobile device detection to optimize navigation
 */
export function redirectAfterAuth(url: string = '/home'): void {
  if (typeof window !== 'undefined') {
    // Check for a redirect parameter in the URL
    const params = new URLSearchParams(window.location.search);
    const redirectUrl = params.get('redirect');
    const targetUrl = redirectUrl || url;
    
    // ADDED 2024-05-16: Detect mobile devices for optimized navigation
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    // [2025-01-05] Removed auth diagnostics logging since diagnostics system was removed
    
    if (isMobile) {
      // For mobile devices, attempt to use history API for smoother experience
      // This approach avoids a full page reload which can be expensive on mobile
      try {
        window.history.pushState({}, '', targetUrl);
        window.dispatchEvent(new Event('popstate'));
        return;
      } catch (err) {
        // Fall back to traditional redirect if history API fails
        logger.warn('History API redirect failed, falling back to traditional redirect', err instanceof Error ? err : new Error(String(err)));
      }
    }
    
    // Use traditional redirect as fallback or for desktop
    window.location.href = targetUrl;
  }
} 