/**
 * prefetch.ts
 * Utilities for prefetching data with smart handling of authentication flow
 * to optimize mobile SSO flow and prevent unnecessary API calls
 * 
 * [2025-05-17] Created to improve mobile authentication performance
 */

import { User } from 'firebase/auth';
import { apiRequest } from '@/lib/api/apiClient';
import { dedupedFetch } from './dedupedFetch';

interface CacheEntry {
  data: any;
  timestamp: number;
  expiresIn: number;
}

interface PrefetchResult {
  path: string;
  data?: any;
  error?: unknown;
  stale?: boolean;
}

interface RequestGroups {
  cached: PrefetchResult[];
  pending: Promise<PrefetchResult>[];
  toFetch: string[];
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes default TTL
const pendingRequests = new Map<string, Promise<PrefetchResult>>();

let lastPrefetchTimestamp = 0;
const DEBOUNCE_INTERVAL = 2000; // 2 seconds between prefetch batches
const REQUEST_TIMEOUT = 8000; // Increase timeout to 8 seconds for slower networks

export async function prefetchData(
  user: User | null,
  paths: string[],
  options: { expiresIn?: number; force?: boolean } = {}
): Promise<PrefetchResult[] | null> {
  const requestId = Math.random().toString(36).substring(7);
  console.log(`[${requestId}] Starting prefetch for paths:`, paths);

  if (!user) {
    console.log(`[${requestId}] No user provided, skipping prefetch`);
    return null;
  }

  // Debounce prefetch requests unless force is true
  const now = Date.now();
  if (!options.force && now - lastPrefetchTimestamp < DEBOUNCE_INTERVAL) {
    return null;
  }
  lastPrefetchTimestamp = now;
  
  const timestamp = Date.now();
  const expiresIn = options.expiresIn || CACHE_TTL;

  // Group requests by cache status to minimize concurrent requests
  const requestGroups = paths.reduce<RequestGroups>((acc, path) => {
    const cacheKey = `${path}-${user.uid}`;
    const cached = cache.get(cacheKey);
    const pending = pendingRequests.get(cacheKey);

    if (cached && timestamp - cached.timestamp < cached.expiresIn) {
      acc.cached.push({ path, data: cached.data });
    } else if (pending) {
      acc.pending.push(pending);
    } else {
      acc.toFetch.push(path);
    }
    return acc;
  }, { cached: [], pending: [], toFetch: [] });

  // Process cached results immediately
  const results: PrefetchResult[] = [...requestGroups.cached];

  // Wait for pending requests, but don't let them block forever
  if (requestGroups.pending.length > 0) {
    try {
      const pendingResults = await Promise.allSettled(requestGroups.pending);
      pendingResults.forEach(result => {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          // Don't let failing promises block the whole prefetch
          console.warn(`[${requestId}] Pending request failed:`, result.reason);
        }
      });
    } catch (error) {
      console.warn(`[${requestId}] Error processing pending requests:`, error);
      // Continue with other requests even if pending ones fail
    }
  }

  // Process new requests in smaller batches
  const BATCH_SIZE = 3;
  for (let i = 0; i < requestGroups.toFetch.length; i += BATCH_SIZE) {
    const batch = requestGroups.toFetch.slice(i, i + BATCH_SIZE);
    const batchPromises = batch.map(async (path) => {
      const cacheKey = `${path}-${user.uid}`;
      console.log(`[${requestId}] Processing path: ${path}, cacheKey: ${cacheKey}`);
      
      const cached = cache.get(cacheKey);
      if (cached && timestamp - cached.timestamp < cached.expiresIn) {
        console.log(`[${requestId}] Using cached data for ${path}`);
        return { path, data: cached.data };
      }

      if (pendingRequests.has(cacheKey)) {
        console.log(`[${requestId}] Using pending request for ${path}`);
        return pendingRequests.get(cacheKey) as Promise<PrefetchResult>;
      }

      const fetchPromise = (async () => {
        try {
          console.log(`[${requestId}] Starting fetch for ${path}`);
          
          // Create an AbortController for timeout functionality
          const controller = new AbortController();
          const timeoutId = setTimeout(() => {
            controller.abort();
            console.log(`[${requestId}] Request timeout for ${path}`);
          }, REQUEST_TIMEOUT);
          
          try {
            // Use our apiRequest function to handle token auth
            const data = await apiRequest(path, {
              headers: {
                'Cache-Control': 'max-age=300'
              },
              signal: controller.signal
            }, user);
            
            clearTimeout(timeoutId);
            console.log(`[${requestId}] Successfully fetched data for ${path}`);
            
            cache.set(cacheKey, {
              data,
              timestamp,
              expiresIn
            });

            return { path, data };
          } catch (error: any) {
            clearTimeout(timeoutId);
            throw error; // Re-throw to be handled in the outer catch
          }
        } catch (error: any) {
          console.error(`[${requestId}] Error prefetching ${path}:`, {
            name: error.name,
            message: error.message,
            code: error.code
          });
          
          // For emotions/common data endpoints, return null data instead of throwing
          if (path.includes('/api/emotions') || path.includes('/api/user/data')) {
            console.log(`[${requestId}] Using empty data for ${path} due to error`);
            return { path, data: path.includes('/api/emotions') ? [] : {} };
          }
          
          // Return cached data if available, even if expired
          const cached = cache.get(cacheKey);
          if (cached) {
            console.log(`[${requestId}] Using stale cache for ${path} due to error`);
            return { path, data: cached.data, stale: true };
          }
          
          // Return an error result, but don't throw to prevent cascading failures
          return { path, error, data: null };
        } finally {
          pendingRequests.delete(cacheKey);
        }
      })();

      pendingRequests.set(cacheKey, fetchPromise);
      return fetchPromise;
    });

    try {
      // Use Promise.allSettled to prevent one request from blocking others
      const batchSettledResults = await Promise.allSettled(batchPromises);
      const batchResults = batchSettledResults
        .filter(result => result.status === 'fulfilled')
        .map(result => (result as PromiseFulfilledResult<PrefetchResult>).value);
      
      results.push(...batchResults);
    } catch (error) {
      console.warn(`[${requestId}] Error processing batch:`, error);
      // Continue with next batch even if this one failed
    }

    // Small delay between batches to prevent overwhelming the server
    if (i + BATCH_SIZE < requestGroups.toFetch.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  return results;
}

export function clearCache() {
  cache.clear();
  pendingRequests.clear();
}

// Only invalidate specific entries
export function invalidateCache(path: string, userId: string) {
  const cacheKey = `${path}-${userId}`;
  cache.delete(cacheKey);
  pendingRequests.delete(cacheKey);
}

/**
 * Prefetch common data that's needed across the application
 * with smart handling of authentication flow to prevent unnecessary API calls
 */
export async function preloadCommonData(user: User | null, isAuthFlow = false) {
  if (!user) return;
  
  try {
    console.log('[Prefetch] Starting common data prefetch', { isAuthFlow });
    const token = await user.getIdToken(false);
    
    // Headers for all requests
    const headers = {
      'Authorization': `Bearer ${token}`,
      ...(isAuthFlow ? { 'x-auth-flow': 'true' } : {})
    };
    
    // Fetch basic user data without subscription validation during auth flow
    const userDataPromise = dedupedFetch('/api/user/data?validateSubscription=false', { 
      headers 
    });
    
    // Get basic emotions data for UI
    const emotionsPromise = dedupedFetch('/api/emotions', { 
      headers 
    });
    
    // Wait for user data and emotions to load first
    const [userData, emotions] = await Promise.all([userDataPromise, emotionsPromise]);
    console.log('[Prefetch] Basic data loaded', { 
      hasUserData: !!userData,
      emotionsCount: emotions?.emotions?.length 
    });
    
    return {
      userData,
      emotions
    };
  } catch (error) {
    console.error('[Prefetch] Error prefetching common data:', error);
    return null;
  }
}

/**
 * Prefetch lessons data with subscription validation handling
 */
export async function preloadLessonsData(user: User | null, skipSubscriptionValidation = false) {
  if (!user) return;
  
  try {
    console.log('[Prefetch] Starting lessons data prefetch');
    const token = await user.getIdToken(false);
    
    // Headers for all requests
    const headers = {
      'Authorization': `Bearer ${token}`,
    };
    
    // Fetch lessons
    const lessonsPromise = dedupedFetch('/api/lessons', { headers });
    
    // Fetch user data with conditional subscription validation
    const userDataUrl = skipSubscriptionValidation 
      ? '/api/user/data?validateSubscription=false'
      : '/api/user/data?validateSubscription=true';
    
    const userDataPromise = dedupedFetch(userDataUrl, { headers });
    
    // Fetch completion status
    const completionsPromise = dedupedFetch('/api/lessons/completion', { headers });
    
    // Wait for all data to load
    const [lessons, userData, completions] = await Promise.all([
      lessonsPromise, 
      userDataPromise, 
      completionsPromise
    ]);
    
    console.log('[Prefetch] Lessons data loaded', {
      lessonCount: lessons?.lessons?.length,
      hasUserData: !!userData,
      completionsCount: completions?.completedLessons?.length
    });
    
    return {
      lessons,
      userData,
      completions
    };
  } catch (error) {
    console.error('[Prefetch] Error prefetching lessons data:', error);
    return null;
  }
}

/**
 * Prefetch entries data 
 */
export async function preloadEntriesData(user: User | null, skipSubscriptionValidation = false) {
  if (!user) return;
  
  try {
    console.log('[Prefetch] Starting entries data prefetch');
    const token = await user.getIdToken(false);
    
    // Headers for all requests
    const headers = {
      'Authorization': `Bearer ${token}`,
    };
    
    // Fetch first page of entries
    const entriesPromise = dedupedFetch('/api/entries?page=1&limit=10', { headers });
    
    // Fetch emotions
    const emotionsPromise = dedupedFetch('/api/emotions', { headers });
    
    // Wait for data to load
    const [entries, emotions] = await Promise.all([entriesPromise, emotionsPromise]);
    
    console.log('[Prefetch] Entries data loaded', {
      entriesCount: entries?.entries?.length,
      emotionsCount: emotions?.emotions?.length
    });
    
    return {
      entries,
      emotions
    };
  } catch (error) {
    console.error('[Prefetch] Error prefetching entries data:', error);
    return null;
  }
} 