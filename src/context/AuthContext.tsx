'use client';

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { GoogleAuthProvider, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged, User, createUserWithEmailAndPassword as firebaseCreateUser, signInWithEmailAndPassword as firebaseSignInWithEmail, updateProfile, signInWithCustomToken, signInWithPopup } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { validatePassword } from '@/lib/security/password';
import { logAuthEvent } from '@/lib/security/audit';
import { apiInterceptor } from '@/lib/api/interceptor';
import debounce from 'lodash/debounce';
import { getCrossTabAuthManager } from '@/lib/auth/crossTabAuth';
// [2025-01-05] Removed auth diagnostics imports since diagnostics system was removed
// Removed forceLogout import - using enhanced regular logout instead
import { recordAuthTime, clearCache } from '@/lib/api/apiClient';
import { isSignInHandoffActive } from '@/lib/auth/signInHandoff';

// Safely check if auth is initialized
let isAuthInitialized = false;
try {
  // Check if auth object is valid
  if (auth && typeof auth.onAuthStateChanged === 'function') {
    isAuthInitialized = true;
  } else {
    console.error('[CONTEXT] AuthContext - Firebase auth is undefined or incomplete');
  }
} catch (error) {
  console.error('[CONTEXT] AuthContext - Error checking auth:', error);
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthInitialized: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  createUserWithEmailAndPassword: (email: string, password: string, firstName: string, lastName: string) => Promise<User | null>;
  signInWithEmailAndPassword: (email: string, password: string) => Promise<User | null>;
  getAuthToken: (forceRefresh?: boolean) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isAuthInitialized: false,
  isAdmin: false,
  signInWithGoogle: async () => null,
  logout: async () => {},
  createUserWithEmailAndPassword: async () => null,
  signInWithEmailAndPassword: async () => null,
  getAuthToken: async () => null,
});

export const useAuth = () => useContext(AuthContext);

interface FirebaseError {
  code: string;
  message: string;
}

// Track authentication attempts to prevent duplicate submits
let isAuthenticating = false;

// Extracted router getter for testability
export function getRouter() {
  return useRouter();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = getRouter();

  // Debounced navigation function
  const debouncedNavigate = debounce(async (path: string) => {
    try {
      await router.replace(path);
    } catch (error) {
      console.error('[CONTEXT] Navigation error:', error);
    }
  }, 100);
  
  // Simple and direct token getter
  const getAuthToken = useCallback(async (forceRefresh = false): Promise<string | null> => {
    if (!user) return null;
    try {
      const token = await user.getIdToken(forceRefresh);
      return token;
    } catch (error) {
      console.error('[CONTEXT] Error getting Firebase token:', error);
      return null;
    }
  }, [user]);

  // Handle auth state navigation
  const handleAuthNavigation = async (user: User | null) => {
    if (typeof window === 'undefined') return;
    
    const pathname = window.location.pathname;
    const isAuthPage = ['/signin', '/signup', '/forgot-password', '/reset-password'].includes(pathname);
    const isPublicPage = ['/', '/privacy', '/terms'].includes(pathname);
    
    if (user) {
      // User is authenticated - redirect auth pages to home
      if (isAuthPage) {
        debouncedNavigate('/home');
      }
    } else {
      // User is not authenticated - redirect non-public pages to signin
      if (!isAuthPage && !isPublicPage) {
        debouncedNavigate('/signin');
      }
    }
  };

  // Logout function - updated to use /api/auth/delete-session and let backend handle redirect and storage/cookie clearing
  const logout = async () => {
    try {
    // [2025-01-05] Removed auth diagnostics call
// Only attempt logout if we have a user
      if (user) {
        setLoading(true);

        // [2025-05-17] Clear API cache on logout
        clearCache();

        // [2024-06-XX] Fix: Use /api/auth/delete-session and let backend handle redirect and storage/cookie clearing
        // Reference: See project_config.md (Authentication & Session Management)
        try {
          // Use fetch with 'same-origin' credentials to ensure cookies are sent/cleared
          const response = await fetch('/api/auth/delete-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin'
          });
          // The backend will return an HTML page that clears storage/cookies and redirects
          // Replace the current page with the backend's response
          if (response.ok) {
            const html = await response.text();
            document.open();
            document.write(html);
            document.close();
            return; // Do not proceed to manual redirect
          }
        } catch (serverError) {
          console.error('[AUTH] Server-side logout error:', serverError);
        }

        // Always sign out the Firebase client
        await signOut(auth);

        // Just in case, manually set our user state to null
        setUser(null);
    // [2025-01-05] Removed auth diagnostics call
}
    } catch (error) {
      console.error('[AUTH] Logout error:', error);
    // [2025-01-05] Removed auth diagnostics call
} finally {
      setLoading(false);
    }
  };

  // Main useEffect for auth state management
  useEffect(() => {
    let unsubscribeAuth: any = null;
    let mounted = true;
    let consistencyCheckInterval: NodeJS.Timeout | null = null;
    
    // Add event tracer for initialization
    // [2025-01-05] Removed auth diagnostics call
// Handle auth state changes
    const handleAuthStateChange = async (authUser: User | null) => {
      // Prevent any state updates if component is unmounted
      if (!mounted) return;
    // [2025-01-05] Removed auth diagnostics call
// Only debug log in production to avoid security issues
      if (process.env.NODE_ENV !== 'production') {
        // Check what we have in localStorage for debugging
        try {
          const storageItems: Record<string, string> = {};
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.includes('firebase') || key.includes('auth'))) {
              storageItems[key] = '[REDACTED]'; // Don't log actual values, just record keys
            }
          }
    // [2025-01-05] Removed auth diagnostics call
} catch (e) {
          console.error('[AUTH] Error inspecting localStorage:', e);
        }
      }
      
      try {
        if (authUser) {
          // Track auth token for debug purposes
          let tokenResult = null;
          try {
            tokenResult = await authUser.getIdTokenResult();
            
            // Extract isAdmin claim from token
            const isAdminClaim = tokenResult.claims.isAdmin === true;
            setIsAdmin(isAdminClaim);
    // [2025-01-05] Removed auth diagnostics call
// Record authentication time
            recordAuthTime();
            
            // Create a session cookie
            try {
              await fetch('/api/auth/session', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'x-auth-flow': 'true'
                },
                body: JSON.stringify({ 
                  idToken: await authUser.getIdToken() 
                }),
              });
            } catch (sessionError) {
              console.error('[AUTH] Failed to create session:', sessionError);
            }
            
          } catch (tokenError) {
    // [2025-01-05] Removed auth diagnostics call
setIsAdmin(false); // Default to non-admin on error
          }
          
          // User signed in
          setUser(authUser);
          handleAuthNavigation(authUser);
          
          // [2025-01-11] Removed periodic auth state inconsistency check
          // The enhanced logout process now handles auth state cleanup comprehensively
          // eliminating the need for periodic checks and forced logouts
        } else {
          // User signed out - reset states
          setUser(null);
          setIsAdmin(false);
          handleAuthNavigation(null);
          
          // Clear API cache on logout
          clearCache();
          
          // Clear consistency check interval when signed out
          if (consistencyCheckInterval) {
            clearInterval(consistencyCheckInterval);
            consistencyCheckInterval = null;
          }
          
          // Make sure any loading state is cleared
          if (typeof window !== 'undefined' && !isSignInHandoffActive()) {
            // Hide any loading overlay
            window.dispatchEvent(new Event('auth:loading:hide'));
            
            // Clear any auth loading state from localStorage
            try {
              localStorage.removeItem('auth_loading_state');
            } catch (e) {
              // Ignore localStorage errors
            }
          }
        }
      } catch (error) {
        console.error('[AUTH] Error handling auth state change:', error);
    // [2025-01-05] Removed auth diagnostics call
// Safe fallback on error - assume signed out
        setUser(null);
        setIsAdmin(false);
        handleAuthNavigation(null);
      } finally {
        setLoading(false);
      }
    };
    
    // Handle redirect result
    const handleRedirectResult = async () => {
      if (typeof window === 'undefined') return;
      
      // Skip processing redirect if the user is already authenticated
      if (user) return;
      
      try {
        // Check if we have a pending redirect
        const result = await getRedirectResult(auth);
        
        if (result?.user) {
          console.log('[AUTH] Google redirect completed successfully');
          
          // User successfully authenticated via redirect
          setUser(result.user);
          
          // Navigate to home on successful auth
          router.replace('/home');
        }
      } catch (error) {
        console.error('[AUTH] Error handling redirect result:', error);
      }
    };

    try {
      if (typeof window !== 'undefined' && auth) {
    // [2025-01-05] Removed auth diagnostics call
// Process any redirect result first
        handleRedirectResult();
        
        // Then set up auth state listener
        unsubscribeAuth = onAuthStateChanged(auth, handleAuthStateChange);
        
        // Add special listener for when a user is auto-logged in after logout
        // This helps us catch the root cause of re-authentication
        let isLoggedOut = !auth.currentUser;
        const windowFocusListener = async () => {
          if (!isLoggedOut) return; // Only care about focus events after logout
          
          // Check if we suddenly have a user after being logged out
          if (auth.currentUser) {
    // [2025-01-05] Removed auth diagnostics call
// Try to get token details - this might provide clues
            try {
              const token = await auth.currentUser.getIdTokenResult();
    // [2025-01-05] Removed auth diagnostics call
} catch (e) {
    // [2025-01-05] Removed auth diagnostics call
}
          }
        };
        
        // Listen for auth state to clear isLoggedOut flag
        const authUpdateListener = (authUser: User | null) => {
          isLoggedOut = !authUser;
          if (!authUser) {
    // [2025-01-05] Removed auth diagnostics call
}
        };
        
        // Add window focus listener to catch re-auth on focus
        if (typeof window !== 'undefined') {
          window.addEventListener('focus', windowFocusListener);
          auth.onAuthStateChanged(authUpdateListener);
        }
        
        // Return cleanup for all listeners
        return () => {
          mounted = false;
          if (unsubscribeAuth) {
            unsubscribeAuth();
          }
          if (consistencyCheckInterval) {
            clearInterval(consistencyCheckInterval);
          }
          if (typeof window !== 'undefined') {
            window.removeEventListener('focus', windowFocusListener);
            auth.onAuthStateChanged(authUpdateListener); // Clean up this listener too
          }
        };
      }
    } catch (error) {
      console.error('[CONTEXT] Error setting up auth state listener:', error);
    // [2025-01-05] Removed auth diagnostics call
setLoading(false);
    }

    return () => {
      mounted = false;
      if (unsubscribeAuth) {
        unsubscribeAuth();
      }
      if (consistencyCheckInterval) {
        clearInterval(consistencyCheckInterval);
      }
    };
  }, [router, logout]);

  // Optimize sign in methods
  const signInWithGoogle = async (): Promise<User | null> => {
    if (isAuthenticating) {
      console.log('[AUTH] Auth already in progress, ignoring duplicate request');
      return null;
    }
    
    if (!isAuthInitialized) {
      console.error('[AUTH] Firebase auth not initialized');
      return null;
    }
    
    try {
      isAuthenticating = true;
      
      console.log('[AUTH] Starting Google sign-in');
      
      // Store redirect state information
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('auth_redirect_started', Date.now().toString());
        sessionStorage.setItem('auth_redirect_provider', 'google');
      }
      
      // Use the server-side OAuth flow which works with ngrok
      window.location.href = '/api/auth/google/start';
      
      return null;
    } catch (error) {
      console.error('[AUTH] Google sign-in error:', error);
      
      isAuthenticating = false;
      throw error;
    }
  };

  const createUserWithEmailAndPassword = async (
    email: string,
    password: string,
    firstName: string,
    lastName: string
  ) => {
    // Prevent multiple sign-up attempts
    if (isAuthenticating) {
      throw new Error('Sign-up already in progress');
    }
    
    isAuthenticating = true;
    setLoading(true);
    
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      setLoading(false);
      isAuthenticating = false;
      throw new Error(passwordValidation.errors.join(', '));
    }

    try {
      const userCredential = await firebaseCreateUser(auth, email, password);
      
      await updateProfile(userCredential.user, {
        displayName: `${firstName} ${lastName}`
      });
      
      setUser(userCredential.user);
      
      // Set isAdmin to false by default
      setIsAdmin(false);
      
      // Call the registration API to set custom claims
      try {
        const token = await userCredential.user.getIdToken();
        await fetch('/api/auth/register', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ firstName, lastName })
        });
      } catch (error) {
        console.error('Error registering user with API:', error);
        // Continue even if this fails - user is still created
      }
      
      await logAuthEvent('email_signup', userCredential.user.uid, {
        email: userCredential.user.email
      });
      
      router.push('/home');
      return userCredential.user;
    } catch (error) {
      const firebaseError = error as FirebaseError;
      console.error('Sign up error:', firebaseError);
      await logAuthEvent('email_signup_error', 'anonymous', {
        error: firebaseError.message,
        email: email
      });
      setUser(null);
      throw firebaseError;
    } finally {
      setLoading(false);
      isAuthenticating = false;
    }
  };

  const signInWithEmailAndPassword = async (
    email: string,
    password: string
  ) => {
    // Prevent multiple sign-in attempts
    if (isAuthenticating) {
      throw new Error('Sign-in already in progress');
    }
    
    isAuthenticating = true;
    setLoading(true);
    
    try {
      const userCredential = await firebaseSignInWithEmail(auth, email, password);
      
      // --- [2024-06-10] Set session cookie for email/password sign-in ---
      try {
        const idToken = await userCredential.user.getIdToken();
        const sessionRes = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken })
        });
        const sessionData = await sessionRes.json();
        if (!sessionRes.ok || !sessionData.success) {
          throw new Error('Session setup failed');
        }
      } catch (sessionErr) {
        console.error('[AUTH] Failed to set session cookie:', sessionErr);
        setUser(null);
        throw new Error('Authentication succeeded but session setup failed. Please try again.');
      }
      // --- [end session cookie logic] ---
      
      setUser(userCredential.user);
      await logAuthEvent('email_signin', userCredential.user.uid, {
        email: userCredential.user.email
      });
      
      router.push('/home');
      return userCredential.user;
    } catch (error) {
      const firebaseError = error as FirebaseError;
      console.error('Sign in error:', firebaseError);
      await logAuthEvent('email_signin_error', 'anonymous', {
        error: firebaseError.message,
        email: email
      });
      setUser(null);
      throw firebaseError;
    } finally {
      setLoading(false);
      isAuthenticating = false;
    }
  };

  useEffect(() => {
    // On mount, check for backend OAuth flow result in URL
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      
      // Check for compressed token parameter first
      const token = url.searchParams.get('token');
      if (token) {
    // [2025-01-05] Removed auth diagnostics call
setLoading(true);
        
        try {
          // 1. First decode the URL encoding
          const urlDecodedToken = decodeURIComponent(token);
          console.log('[AUTH DEBUG] Successfully decoded URL component');

          // 2. Split the compressed token by the delimiter
          const compressedParts = urlDecodedToken.split('~');

          
          // 3. Decode each part separately with base64 URL-safe decoding
          const decodedParts = compressedParts.map(part => {
            // Restore base64 standard characters
            let safeToken = part.replace(/-/g, '+').replace(/_/g, '/');
            // Add padding if needed
            while (safeToken.length % 4) {
              safeToken += '=';
            }
            return atob(safeToken);
          });
          
          // 4. Join parts back with dot delimiter (Firebase JWT format)
          const decodedToken = decodedParts.join('.');

          
          // Sign in with the token
          signInWithCustomToken(auth, decodedToken)
            .then((userCredential) => {
    // [2025-01-05] Removed auth diagnostics call
setUser(userCredential.user);
              router.replace('/home');
            })
            .catch((error) => {
    // [2025-01-05] Removed auth diagnostics call
setUser(null);
              setLoading(false);
            });
        } catch (decodeError) {
    // [2025-01-05] Removed auth diagnostics call
setUser(null);
          setLoading(false);
        }
        return;
      }
      
      // Check for session parameter as fallback
      const sessionId = url.searchParams.get('session');
      if (sessionId) {
    // [2025-01-05] Removed auth diagnostics call
// Retrieve the token from the server using the session ID
        setLoading(true);
        fetch('/api/auth/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId })
        })
          .then(response => {
            if (!response.ok) {
              throw new Error(`Token retrieval failed: ${response.status}`);
            }
            return response.json();
          })
          .then(data => {
            if (!data.success || !data.token) {
              throw new Error('Invalid token response');
            }
    // [2025-01-05] Removed auth diagnostics call
// Sign in with the token
            return signInWithCustomToken(auth, data.token);
          })
          .then((userCredential) => {
            if (userCredential) {
    // [2025-01-05] Removed auth diagnostics call
setUser(userCredential.user);
              router.replace('/home');
            }
          })
          .catch((error) => {
    // [2025-01-05] Removed auth diagnostics call
setUser(null);
            setLoading(false);
          });
        return;
      }
    }
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthInitialized,
        isAdmin,
        signInWithGoogle,
        logout,
        createUserWithEmailAndPassword,
        signInWithEmailAndPassword,
        getAuthToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
