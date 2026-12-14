'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import LoadingHeart from '@/components/ui/LoadingHeart';
import { getCrossTabAuthManager, useCrossTabAuth } from '@/lib/auth/crossTabAuth';

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, isAuthInitialized, getAuthToken } = useAuth();
  const [isVerifying, setIsVerifying] = useState(false);
  const router = useRouter();
  const pathname = usePathname() || '/';

  // Handle cross-tab auth events
  useCrossTabAuth((event) => {
    if (event.type === 'SIGN_OUT' || event.type === 'SESSION_EXPIRED') {
      // Redirect to signin page
      const redirectPath = `/signin?redirect=${encodeURIComponent(pathname)}`;
      router.replace(redirectPath);
    }
  });

  useEffect(() => {
    // Handle authentication redirects
    if (!loading && isAuthInitialized && !user) {
      const redirectPath = `/signin?redirect=${encodeURIComponent(pathname)}`;
      router.replace(redirectPath);
      return;
    }
  }, [user, loading, isAuthInitialized, router, pathname]);

  useEffect(() => {
    let mounted = true;

    // Verify session on mount and when pathname changes
    const verifySession = async () => {
      if (!user || isVerifying) return;

      try {
        setIsVerifying(true);
        console.log('[Protected Layout] Verifying session with token');

        // Get the Firebase ID token
        const token = await getAuthToken();
        
        if (!token) {
          throw new Error('No authentication token available');
        }

        const response = await fetch('/api/auth/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('[Protected Layout] Session verification failed:', errorText);
          throw new Error('Session verification failed');
        }

        console.log('[Protected Layout] Session verified successfully');
      } catch (error) {
        console.error('[Protected Layout] Session error:', error);
        // Session is invalid
        const authManager = getCrossTabAuthManager();
        if (authManager) {
          authManager.sessionExpired();
          // Let the cross-tab auth event handler handle the redirect
        }
      } finally {
        if (mounted) {
          setIsVerifying(false);
        }
      }
    };

    verifySession();

    return () => {
      mounted = false;
    };
  }, [user, router, pathname, isVerifying, getAuthToken]);

  // Show loading state while auth is initializing
    if (loading || !isAuthInitialized) {
    return <LoadingHeart message="" />;
  }

  // Don't render anything if not authenticated (will be redirected)
  if (!user) {
    return null;
  }

  // Render children when authenticated
  return <>{children}</>;
} 