'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { FaHome, FaHeart, FaHistory, FaChartBar, FaTools, FaBookOpen } from 'react-icons/fa';
import { IconType } from 'react-icons';
import { ComponentType, useCallback, useEffect, useMemo, useState } from 'react';
import React from 'react';

// Add timestamp logging helper
const logWithTime = (message: string, data?: any) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] Navigation: ${message}`, data ? data : '');
};

interface NavItem {
  path: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  dataNav: string;
}

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [tourHighlightNav, setTourHighlightNav] = useState<string | undefined>(undefined);
  
  // Function to detect dark mode from document class
  const isDarkMode = () => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  };
  
  const navItems: NavItem[] = useMemo(() => [
    { path: '/home', label: 'Home', icon: FaHome as ComponentType<{ className?: string }>, dataNav: 'home' },
    { path: '/make-entry', label: 'Make Entry', icon: FaHeart as ComponentType<{ className?: string }>, dataNav: 'make-entry' },
    { path: '/history', label: 'History', icon: FaHistory as ComponentType<{ className?: string }>, dataNav: 'history' },
    { path: '/chart', label: 'Charts', icon: FaChartBar as ComponentType<{ className?: string }>, dataNav: 'chart' },
    { path: '/tools', label: 'Tools', icon: FaTools as ComponentType<{ className?: string }>, dataNav: 'tools' },
    { path: '/resources', label: 'Resources', icon: FaBookOpen as ComponentType<{ className?: string }>, dataNav: 'resources' },
  ], []);
  
  const isActive = useCallback((path: string) => pathname === path, [pathname]);
  
  // Simple event listener for tour highlighting
  useEffect(() => {
    const handleTourHighlight = (event: any) => {
      const navName = event.detail?.navName;
      const isMobile = event.detail?.isMobile;
      
      setTourHighlightNav(navName);
      
      // Additional handling for mobile navigation items
      if (typeof document !== 'undefined' && isMobile && navName) {
        const mobileEl = document.querySelector(`[data-nav-mobile="${navName}"]`);
        if (mobileEl) {
          // Ensure it's above the overlay
          (mobileEl as HTMLElement).style.zIndex = '10001';
          (mobileEl as HTMLElement).style.position = 'relative';
          (mobileEl as HTMLElement).style.backgroundColor = 'white';
          (mobileEl as HTMLElement).style.color = '#7c3aed';
        }
      }
    };
    
    window.addEventListener('tour-highlight-nav', handleTourHighlight);
    return () => {
      window.removeEventListener('tour-highlight-nav', handleTourHighlight);
    };
  }, []);

  // Log navigation changes
  useEffect(() => {
    logWithTime('Path changed', {
      from: window.location.pathname,
      to: pathname,
      timestamp: performance.now()
    });
  }, [pathname]);

  // Prefetch all navigation paths and log timing
  useEffect(() => {
    const startTime = performance.now();
    
    const prefetchRoutes = async () => {
      try {
        await Promise.all(
          navItems.map(async item => {
            const itemStartTime = performance.now();
            try {
              if (typeof router.prefetch === 'function') {
                await router.prefetch(item.path);
              }
              const itemEndTime = performance.now();
              logWithTime(`Prefetched route: ${item.path}`, {
                duration: `${(itemEndTime - itemStartTime).toFixed(2)}ms`
              });
            } catch (error) {
              console.warn(`Failed to prefetch route: ${item.path}`, error);
            }
          })
        );
        const endTime = performance.now();
        logWithTime('All routes prefetched', {
          totalDuration: `${(endTime - startTime).toFixed(2)}ms`,
          routeCount: navItems.length
        });
      } catch (error) {
        console.warn('Failed to prefetch routes:', error);
      }
    };

    prefetchRoutes();
  }, [navItems, router]);
  
  const handleNavClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    const clickTime = performance.now();
    logWithTime('Navigation clicked', {
      from: pathname,
      to: path,
      timestamp: clickTime
    });

    if (pathname === path) {
      e.preventDefault();
      logWithTime('Navigation prevented - same path', { path });
      return;
    }
  }, [pathname]);
  
  const isMobile = typeof window !== 'undefined' ? window.innerWidth <= 768 : false;

  // Desktop Navigation
  const DesktopNav = () => (
    <nav className="h-full bg-white dark:bg-dark-bg shadow-lg dark:shadow-md border-r border-gray-100 dark:border-dark-border theme-transition nav-menu">
      <div className="flex flex-col py-4">
        {navItems.map((item) => {
          // Use a simple class-based approach for tour highlighting
          const isTourHighlighted = tourHighlightNav === item.dataNav;
          
          // Create different classes for light/dark mode
          const baseClasses = "flex items-center space-x-3 px-6 py-3 mx-2 rounded-lg transition-colors";
          const activeClasses = "bg-purple-100 dark:bg-purple-900/90 text-purple-600 dark:text-purple-300";
          const inactiveClasses = "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-dark-card";
          
          // More vibrant highlighted classes for better visibility
          const highlightedClasses = isDarkMode() 
            ? "bg-purple-600 text-white relative z-[10001] border-2 border-white font-bold" 
            : "bg-white text-purple-700 relative z-[10001] border-2 border-purple-700 font-bold";

          // Combine the classes
          const classes = `${baseClasses} ${
            isTourHighlighted 
              ? highlightedClasses
              : isActive(item.path) 
                ? activeClasses 
                : inactiveClasses
          } theme-transition`;
          
          return (
            <div id={`nav-${item.dataNav}`} key={item.path} className="block">
              <Link 
                href={item.path}
                data-nav={item.dataNav}
                onClick={(e) => handleNavClick(e, item.path)}
                className={classes}
                prefetch={true}
              >
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {React.createElement(item.icon as any, {
                  className: 'w-5 h-5',
                })}
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            </div>
          );
        })}
      </div>
    </nav>
  );

  // Mobile Navigation
  const MobileNav = () => (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-dark-bg border-t border-gray-200 dark:border-dark-border z-[10001] theme-transition nav-menu">
      <div className="flex justify-around items-center h-16 px-4 max-w-md mx-auto">
        {navItems.map((item) => {
          // Determine if this item is highlighted by the tour
          const isTourHighlighted = tourHighlightNav === item.dataNav;
          
          // Enhanced styling for mobile highlighted items
          const mobileHighlightStyle = isTourHighlighted ? {
            backgroundColor: isDarkMode() ? '#7c3aed' : 'white',
            color: isDarkMode() ? 'white' : '#7c3aed', 
            position: 'relative' as const,
            zIndex: 10002, // High enough to appear above overlay
            padding: '8px 4px',
            borderRadius: '8px',
            boxShadow: '0 0 0 4px #7c3aed, 0 2px 10px rgba(124, 58, 237, 0.6)',
            border: isDarkMode() ? '2px solid #ffffff' : '2px solid #7c3aed',
            transform: 'translateY(-5px)',
            fontWeight: 'bold'
          } : {};
          
          return (
            <Link 
              key={item.path} 
              href={item.path}
              data-nav={item.dataNav}
              data-nav-mobile={item.dataNav}
              onClick={(e) => handleNavClick(e, item.path)}
              className={`flex flex-col items-center justify-center flex-1 py-1 text-center ${
                isTourHighlighted
                  ? 'mobile-tour-highlight'
                  : isActive(item.path)
                    ? 'text-purple-600 dark:text-purple-400' 
                    : 'text-gray-600 dark:text-gray-300 opacity-50'
              } theme-transition`}
              prefetch={true}
              style={mobileHighlightStyle}
            >
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {React.createElement(item.icon as any, {
                className: 'w-5 h-5',
                style: isTourHighlighted ? {
                  color: isDarkMode() ? 'white' : '#7c3aed',
                  fill: isDarkMode() ? 'white' : '#7c3aed',
                } : undefined
              })}
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );

  return (
    <>
      <div className="hidden md:block h-full">
        <DesktopNav />
      </div>
      <div className="block md:hidden">
        <MobileNav />
      </div>
    </>
  );
}
