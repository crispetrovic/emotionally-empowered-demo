/**
 * Utility to completely reset the authentication state
 * This is used for signout and error recovery
 */

import logger from '@/utils/logger';

/**
 * Resets all authentication state in the application
 * Clears localStorage, sessionStorage, cookies, and resets UI
 */
export function resetAuthState() {
  // Clear localStorage items
  const localStorageKeys = [
    'auth_state',
    'auth_token',
    'auth_refresh_token',
    'auth_provider',
    'auth_loading_state',
    'firebase:host:emotionally-empowered.firebaseapp.com',
    'firebase:authUser:AIzaSyDgDUu1PRXDA80wjlBwzNA8-HNnefxNnlM:[DEFAULT]'
  ];
  
  localStorageKeys.forEach(key => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      logger.error(`Error removing ${key} from localStorage`, e as Error, undefined, undefined, '/lib/auth/resetAuth.ts');
    }
  });
  
  // Clear sessionStorage items (firebase sometimes uses this)
  const sessionStorageKeys = [
    'auth_state',
    'firebase:host:emotionally-empowered.firebaseapp.com',
    'firebase:authUser:AIzaSyDgDUu1PRXDA80wjlBwzNA8-HNnefxNnlM:[DEFAULT]'
  ];
  
  sessionStorageKeys.forEach(key => {
    try {
      sessionStorage.removeItem(key);
    } catch (e) {
      logger.error(`Error removing ${key} from sessionStorage`, e as Error, undefined, undefined, '/lib/auth/resetAuth.ts');
    }
  });
  
  // Clear client-side cookies that might be related to auth
  try {
    document.cookie.split(';').forEach(cookie => {
      const [name] = cookie.trim().split('=');
      if (name.includes('firebase') || name.includes('auth') || name.includes('session')) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;`;
      }
    });
  } catch (e) {
    logger.error('Error clearing cookies', e as Error, undefined, undefined, '/lib/auth/resetAuth.ts');
  }
  
  // Reset UI state - hide loading overlay
  try {
    window.dispatchEvent(new Event('auth:loading:hide'));
  } catch (e) {
    logger.error('Error dispatching auth:loading:hide event', e as Error, undefined, undefined, '/lib/auth/resetAuth.ts');
  }
  
  logger.info('Auth state reset complete', undefined, undefined, undefined, '/lib/auth/resetAuth.ts');
}

/**
 * Completely resets auth and redirects to signin page
 */
export function resetAuthAndRedirect() {
  resetAuthState();
  
  // Redirect to signin
  try {
    window.location.replace(`/signin?reset=${Date.now()}`);
  } catch (e) {
    logger.error('Error redirecting to signin', e as Error, undefined, undefined, '/lib/auth/resetAuth.ts');
    // Fallback
    window.location.href = '/signin';
  }
}

export default {
  resetAuthState,
  resetAuthAndRedirect
}; 