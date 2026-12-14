import { NextRequest, NextResponse } from 'next/server';

/**
 * Provides the resetAuth utility as a public JavaScript module
 * Used to reset auth state in critical situations like logout
 */
export async function GET(request: NextRequest) {
  // The JavaScript module content
  const jsContent = `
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
      console.error(\`Error removing \${key} from localStorage:\`, e);
    }
  });
  
  // Clear sessionStorage items (firebase sometimes uses this)
  try {
    sessionStorage.clear();
  } catch (e) {
    console.error('Error clearing sessionStorage:', e);
  }
  
  // Clear client-side cookies that might be related to auth
  try {
    document.cookie.split(';').forEach(cookie => {
      const [name] = cookie.trim().split('=');
      if (name.includes('firebase') || name.includes('auth') || name.includes('session')) {
        document.cookie = \`\${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;\`;
      }
    });
  } catch (e) {
    console.error('Error clearing cookies:', e);
  }
  
  // Reset UI state - hide loading overlay
  try {
    window.dispatchEvent(new Event('auth:loading:hide'));
  } catch (e) {
    console.error('Error dispatching auth:loading:hide event:', e);
  }
  
  console.log('Auth state reset complete');
}

/**
 * Completely resets auth and redirects to signin page
 */
export function resetAuthAndRedirect() {
  resetAuthState();
  
  // Redirect to signin
  try {
    window.location.replace(\`/signin?reset=\${Date.now()}\`);
  } catch (e) {
    console.error('Error redirecting to signin:', e);
    // Fallback
    window.location.href = '/signin';
  }
}
  `;

  return new NextResponse(jsContent, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript',
      'Cache-Control': 'no-store, must-revalidate'
    }
  });
} 