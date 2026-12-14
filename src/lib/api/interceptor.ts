'use client';

/**
 * API interceptor to handle global error states
 * Used to intercept unauthorized responses and handle logout
 */

import { useAuth } from '@/context/AuthContext';
import { useEffect } from 'react';
import logger from '@/utils/logger';

// Add timestamp logging helper
const logWithTime = (message: string, data?: any) => {
  const timestamp = new Date().toISOString();
  logger.info(`[${timestamp}] API: ${message}`, data, 'API-INTERCEPTOR', undefined, '/lib/api/interceptor.ts');
};

class ApiInterceptor {
  private static instance: ApiInterceptor;
  private abortControllers: Set<AbortController> = new Set();
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  private pendingRequests: Map<string, Promise<Response>> = new Map();

  private constructor() {}

  static getInstance(): ApiInterceptor {
    if (!ApiInterceptor.instance) {
      ApiInterceptor.instance = new ApiInterceptor();
    }
    return ApiInterceptor.instance;
  }

  createAbortController(): AbortController {
    const controller = new AbortController();
    this.abortControllers.add(controller);
    return controller;
  }

  removeAbortController(controller: AbortController) {
    this.abortControllers.delete(controller);
  }

  abortAllRequests() {
    this.abortControllers.forEach(controller => {
      controller.abort();
    });
    this.abortControllers.clear();
    this.pendingRequests.clear();
  }

  private getCacheKey(input: RequestInfo | URL, init?: RequestInit): string {
    const url = input.toString();
    const method = init?.method || 'GET';
    return `${method}:${url}`;
  }

  private isCacheValid(timestamp: number): boolean {
    return Date.now() - timestamp < this.CACHE_TTL;
  }

  async fetch(input: RequestInfo | URL, init?: RequestInit, authToken?: string): Promise<Response> {
    const startTime = performance.now();
    const controller = this.createAbortController();
    const url = input.toString();
    
    logWithTime(`Request started for ${url}`, {
      method: init?.method || 'GET',
      headers: init?.headers
    });
    
    try {
      // Check if there's a pending request for this URL
      const pendingRequest = this.pendingRequests.get(url);
      if (pendingRequest) {
        return pendingRequest;
      }

      // Check cache for GET requests
      if ((!init?.method || init.method === 'GET') && !init?.headers) {
        const cached = this.cache.get(url);
        if (cached && this.isCacheValid(cached.timestamp)) {
          return new Response(JSON.stringify(cached.data), {
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }

      // Prepare headers
      const headers = new Headers();
      
      // First copy any existing headers
      if (init?.headers) {
        if (init.headers instanceof Headers) {
          init.headers.forEach((value, key) => {
            headers.set(key, value);
          });
        } else {
          Object.entries(init.headers).forEach(([key, value]) => {
            headers.set(key, value);
          });
        }
      }
      
      // Then add our default headers
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');

      const response = await fetch(input, {
        ...init,
        headers,
        signal: controller.signal
      });

      const endTime = performance.now();
      logWithTime(`Response received for ${url}`, {
        status: response.status,
        duration: `${(endTime - startTime).toFixed(2)}ms`,
        ok: response.ok
      });

      if (response.status === 401) {
        logWithTime(`Unauthorized error for ${url}`, {
          headers: Object.fromEntries(headers.entries())
        });
        
        window.dispatchEvent(new StorageEvent('storage', {
          key: 'authState',
          newValue: 'logged_out'
        }));
        throw new Error('Unauthorized');
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        logWithTime(`Error response for ${url}`, {
          status: response.status,
          error: errorData,
          headers: Object.fromEntries(headers.entries())
        });
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      // Cache successful GET responses
      if ((!init?.method || init.method === 'GET') && response.ok) {
        const clonedResponse = response.clone();
        const data = await clonedResponse.json();
        this.cache.set(url, {
          data,
          timestamp: Date.now()
        });
      }

      return response;
    } catch (error: any) {
      const endTime = performance.now();
      logWithTime(`Request failed for ${url}`, {
        error: error.message,
        duration: `${(endTime - startTime).toFixed(2)}ms`,
        stack: error.stack
      });
      throw error;
    } finally {
      this.pendingRequests.delete(url);
      this.removeAbortController(controller);
    }
  }

  clearCache() {
    this.cache.clear();
  }
}

export function apiInterceptor() {
  const { logout } = useAuth();

  useEffect(() => {
    // This is no longer needed as we're using the apiClient for
    // authenticated requests which already handles errors
    // We're keeping this component to avoid breaking changes
  }, [logout]);

  return null;
} 