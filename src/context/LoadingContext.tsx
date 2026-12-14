'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { usePathname } from 'next/navigation';

// Add diagnostic logging
console.log('[CONTEXT] LoadingContext.tsx - Module initialization');

interface LoadingContextType {
  isLoading: boolean;
  startLoading: () => void;
  endLoading: () => void;
}

const LoadingContext = createContext<LoadingContextType>({
  isLoading: false,
  startLoading: () => {},
  endLoading: () => {},
});

export const useLoading = () => useContext(LoadingContext);

interface LoadingProviderProps {
  children: ReactNode;
}

export function LoadingProvider({ children }: LoadingProviderProps) {
  console.log('[CONTEXT] LoadingProvider - Component rendering');
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadingCount, setLoadingCount] = useState(0);
  const pathname = usePathname();

  // Log initial render with router information
  useEffect(() => {
    console.log('[CONTEXT] LoadingProvider - Mounted, pathname:', pathname);
    
    return () => {
      console.log('[CONTEXT] LoadingProvider - Unmounting');
    };
  }, []);

  const startLoading = () => {
    console.log('[CONTEXT] LoadingProvider - startLoading called');
    setLoadingCount(prev => prev + 1);
    setIsLoading(true);
  };

  const endLoading = () => {
    console.log('[CONTEXT] LoadingProvider - endLoading called');
    setLoadingCount(prev => {
      const newCount = Math.max(0, prev - 1);
      if (newCount === 0) {
        setIsLoading(false);
      }
      return newCount;
    });
  };

  // Reset loading state on route change
  useEffect(() => {
    console.log('[CONTEXT] LoadingProvider - Route changed to:', pathname);
    setLoadingCount(0);
    setIsLoading(false);
  }, [pathname]);

  try {
    return (
      <LoadingContext.Provider value={{ isLoading, startLoading, endLoading }}>
        {children}
      </LoadingContext.Provider>
    );
  } catch (error) {
    console.error('[CONTEXT] LoadingProvider - Render error:', error);
    // Provide fallback UI instead of crashing
    return (
      <div className="p-2 bg-red-100 border border-red-300 rounded">
        <p>Loading context error. Please refresh the page.</p>
      </div>
    );
  }
} 