/**
 * dedupedFetch.ts
 * Provides enhanced fetch functionality with request deduplication,
 * caching, and better error handling.
 * 
 * [2024-06-10] Created to address performance bottlenecks in API calls
 * [2025-05-17] Enhanced for mobile SSO optimization with adaptive timeout
 */

// Map to store in-flight requests
const pendingRequests = new Map<string, Promise<any>>();

// Create a cache key from a URL and fetch options
function createCacheKey(url: string, options: RequestInit = {}): string {
  // Enhanced caching strategy for more reliable deduplication
  
  // Create a stable representation of the options, excluding body which might be a stream
  const { body, ...restOptions } = options;
  
  // For auth-related requests, simplify the URL to increase deduplication chances
  // This helps catch slight variations in query parameters
  let normalizedUrl = url;
  if (url.includes('/api/auth/') || 
      url.includes('/api/user/data') || 
      url.includes('/api/emotions')) {
    // Strip query params for better matching
    const baseUrl = url.split('?')[0]; 
    
    // Create a sorted, normalized set of query parameters
    const searchParams = new URLSearchParams(url.split('?')[1] || '');
    const normalizedParams = new URLSearchParams();
    
    // Add important params back in a consistent order
    if (searchParams.has('validateSubscription')) {
      normalizedParams.set('validateSubscription', searchParams.get('validateSubscription') || 'false');
    }
    
    // Reconstruct URL with normalized params
    normalizedUrl = baseUrl + (normalizedParams.toString() ? `?${normalizedParams.toString()}` : '');
  }
  
  // For POST/PUT requests with JSON body, include the body in the cache key
  let bodyKey = '';
  if (body && typeof body === 'string' && (options.method === 'POST' || options.method === 'PUT')) {
    try {
      // Try to parse and include the body in a stable format
      bodyKey = JSON.stringify(JSON.parse(body));
    } catch (e) {
      // If not valid JSON, use the body as is for the key
      bodyKey = body;
    }
  }
  
  // Include authorization header in cache key if present, but normalize it
  const hasAuth = options.headers && 
    typeof options.headers === 'object' && 
    'Authorization' in options.headers;
  
  // Include auth flow flag in cache key
  const isAuthFlow = options.headers && 
    typeof options.headers === 'object' && 
    'x-auth-flow' in options.headers;
  
  return `${normalizedUrl}:${JSON.stringify({
    ...restOptions,
    hasAuth,
    isAuthFlow,
  })}:${bodyKey}`;
}

/**
 * Determine if the current request is part of an auth flow based on options
 */
function isAuthFlowRequest(options: RequestInit = {}): boolean {
  return !!(options.headers && 
    typeof options.headers === 'object' && 
    'x-auth-flow' in options.headers);
}

/**
 * Enhanced fetch function with built-in deduplication
 * Prevents redundant API calls with identical parameters
 */
export async function dedupedFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const cacheKey = createCacheKey(url, options);
  const isAuthFlow = isAuthFlowRequest(options);
  
  // Determine timeout based on context - longer during auth flow
  const pendingTimeout = isAuthFlow ? 2000 : 100; // 2 seconds for auth flow, 100ms for regular
  
  // If there's already a pending request with the same URL and options, return it
  if (pendingRequests.has(cacheKey)) {
    console.log(`[DedupedFetch] Reusing in-flight request for: ${url}${isAuthFlow ? ' (auth flow)' : ''}`);
    return pendingRequests.get(cacheKey) as Promise<T>;
  }
  
  // Create a new request promise
  console.log(`[DedupedFetch] New request: ${url}${isAuthFlow ? ' (auth flow)' : ''}`);
  const promise = fetch(url, options)
    .then(async (response) => {
      // Clone response to reuse it if needed
      const cloned = response.clone();
      
      // We will try to parse as JSON, but fall back to text
      if (!response.ok) {
        const errorText = await cloned.text();
        throw new Error(`Request failed with status ${response.status}: ${errorText}`);
      }
      
      try {
        // Try to parse as JSON first
        return await response.json();
      } catch (e) {
        // If not JSON, return as text
        return await cloned.text();
      }
    })
    .finally(() => {
      // Remove from pendingRequests after a timeout - longer during auth flow
      setTimeout(() => {
        pendingRequests.delete(cacheKey);
        console.log(`[DedupedFetch] Removed from pending: ${url}`);
      }, pendingTimeout);
    });
  
  // Store the promise in pendingRequests
  pendingRequests.set(cacheKey, promise);
  
  return promise as Promise<T>;
}

/**
 * Clear all pending requests from the cache
 */
export function clearPendingRequests(): void {
  pendingRequests.clear();
}

/**
 * Check if there are any pending requests
 */
export function hasPendingRequests(): boolean {
  return pendingRequests.size > 0;
}

/**
 * Get the count of pending requests
 */
export function getPendingRequestCount(): number {
  return pendingRequests.size;
} 