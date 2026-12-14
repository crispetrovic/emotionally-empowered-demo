/**
 * useAuthenticatedFetch.ts
 * Hook that provides deduplicated, authenticated API requests
 * with smart handling of auth flow and subscription validation
 * 
 * Created: [2025-05-17]
 * Updated: [2025-05-17] Enhanced for mobile SSO optimization
 */

import { useAuth } from '@/context/AuthContext';
import { useCallback } from 'react';
import { apiRequest, apiGet, apiPost, apiPut, apiDelete } from '@/lib/api/apiClient';

type RequestOptions = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>;
  isAuthFlow?: boolean;
  skipSubscriptionValidation?: boolean;
  bypassCache?: boolean;
  cacheTTL?: number;
};

/**
 * Hook for making authenticated API requests with built-in deduplication,
 * caching, and smart handling of authentication flows
 */
export function useAuthenticatedFetch() {
  const { user } = useAuth();

  // Helper to determine if a request is likely part of the auth flow
  const isLikelyAuthFlow = useCallback(() => {
    if (typeof window !== 'undefined') {
      // Check for recently loaded page (within 15 seconds)
      const pageLoadTime = window.performance?.timing?.navigationStart || Date.now();
      const timeSincePageLoad = Date.now() - pageLoadTime;
      const isRecentPageLoad = timeSincePageLoad < 15000;
      
      // Check if we're on an auth-related page
      const isAuthRelatedPage = 
        window.location.pathname === '/signin' || 
        window.location.pathname === '/home' ||
        window.location.pathname.includes('/auth/');
      
      // Check for recent authentication
      const authTokenRecentlyIssued = !!(
        window.localStorage && 
        window.localStorage.getItem('lastAuthTime') && 
        (Date.now() - parseInt(window.localStorage.getItem('lastAuthTime') || '0')) < 120000
      ); // 2 minutes
        
      return (isRecentPageLoad && isAuthRelatedPage) || authTokenRecentlyIssued;
    }
    return false;
  }, []);

  /**
   * Make an authenticated API request with deduplication and caching
   */
  const fetchWithAuth = useCallback(async <T = any>(
    url: string,
    options: RequestOptions = {}
  ): Promise<T> => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Let apiClient handle the details
    return apiRequest<T>(
      url, 
      {
        ...options
      },
      user,
      options.bypassCache
    );
  }, [user, isLikelyAuthFlow]);

  /**
   * Convenience methods for different HTTP methods
   */
  const get = useCallback(<T = any>(
    url: string, 
    options: RequestOptions = {}
  ): Promise<T> => {
    return apiGet<T>(url, user, options.bypassCache);
  }, [user, isLikelyAuthFlow]);

  const post = useCallback(<T = any>(
    url: string, 
    data: any,
    options: RequestOptions = {}
  ): Promise<T> => {
    return apiPost<T>(url, data, user);
  }, [user, isLikelyAuthFlow]);

  const put = useCallback(<T = any>(
    url: string, 
    data: any,
    options: RequestOptions = {}
  ): Promise<T> => {
    return apiPut<T>(url, data, user);
  }, [user, isLikelyAuthFlow]);

  const del = useCallback(<T = any>(
    url: string,
    options: RequestOptions = {}
  ): Promise<T> => {
    return apiDelete<T>(url, user);
  }, [user, isLikelyAuthFlow]);

  return {
    fetchWithAuth,
    get,
    post,
    put,
    delete: del,
    isAuthenticated: !!user,
    isLikelyAuthFlow
  };
} 