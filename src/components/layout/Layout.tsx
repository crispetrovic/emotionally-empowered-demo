import { ReactNode, useEffect, useState, createContext, useRef } from 'react';
import Header from './Header';
import Navigation from './Navigation';
import { usePathname } from 'next/navigation';
import { useLoading } from '@/context/LoadingContext';
import { useAuth } from '@/context/AuthContext';
import { preloadCommonData } from '@/utils/prefetch';
import CustomStyles from './CustomStyles';

interface LayoutProps {
  children: ReactNode;
  title?: string;
  showBack?: boolean;
  showNavigation?: boolean;
  className?: string;
}

// Context to provide sidebar ref
export const SidebarPortalContext = createContext<React.RefObject<HTMLDivElement> | null>(null);

export default function Layout({ 
  children, 
  title, 
  showBack = false,
  showNavigation = true,
  className
}: LayoutProps) {
  const pathname = usePathname();
  const { isLoading } = useLoading();
  const { user } = useAuth();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);

  // Only preload data once when user logs in, not on every route change
  useEffect(() => {
    if (user) {
      // Use Promise.allSettled to handle errors gracefully
      Promise.allSettled([
        preloadCommonData(user)
          .catch(error => {
            console.error('Error preloading data:', error);
            return null;
          })
      ]);
    }
  }, [user]); // Only depend on user, not pathname

  // Set document title with useEffect instead of using Head component
  useEffect(() => {
    // Combine app name with page title if provided
    const pageTitle = title ? `Emotionally Empowered - ${title}` : 'Emotionally Empowered';
    document.title = pageTitle;
  }, [title]);
  
  return (
    <SidebarPortalContext.Provider value={layoutRef}>
      <div ref={layoutRef} className={`min-h-screen bg-[#f3defc] dark:bg-dark-bg theme-transition ${className || ''}`}
        style={{ maxWidth: '100vw', boxSizing: 'border-box', overflowX: 'hidden' }}>
        <CustomStyles />
        <Header showBack={showBack} />
        
        <div className="flex">
          {/* Desktop Navigation */}
          {showNavigation && (
            <div className="hidden md:block w-64 min-h-[calc(100vh-4rem)] flex-shrink-0">
              <div ref={sidebarRef} className="w-64 h-[calc(100vh-4rem)]">
                <Navigation />
              </div>
            </div>
          )}
          
          {/* Main Content */}
          <main className={`flex-1 pb-24 md:pb-8 px-4 sm:px-4 py-6 ${showNavigation ? 'md:pl-8' : ''}`}>
            <div className="w-full max-w-[calc(100vw-2rem)] sm:max-w-4xl mx-auto relative">
              {/* Global loading overlay - only show for actual loading states */}
              {isLoading && (
                <div className="absolute inset-0 bg-white/50 dark:bg-dark-bg/50 backdrop-blur-sm z-50 flex items-center justify-center">
                  <div className="flex flex-col items-center">
                    <div className="h-8 w-8 border-3 border-purple-600 dark:border-purple-400 border-t-transparent rounded-full animate-spin"></div>
                    <div className="mt-4 text-purple-600 dark:text-purple-400 font-medium">Loading...</div>
                  </div>
                </div>
              )}
              
              {children}
            </div>
          </main>
        </div>
        
        {/* Mobile Navigation */}
        {showNavigation && (
          <div className="md:hidden">
            <Navigation />
          </div>
        )}
      </div>
    </SidebarPortalContext.Provider>
  );
}
