'use client';

import React, { useEffect, useState } from 'react';

// This component helps manage the tour navigation highlighting
export default function TourNavHighlight() {
  const [highlightedNav, setHighlightedNav] = useState<string | null>(null);
  
  useEffect(() => {
    // Listen for tour highlight events
    const handleTourHighlight = (event: CustomEvent) => {
      const navName = event.detail?.navName;
      const isMobile = event.detail?.isMobile;
      
      setHighlightedNav(navName || null);
      
      // Handle removing all highlights first
      if (typeof document !== 'undefined') {
        document.querySelectorAll('[data-nav], [data-nav-mobile]').forEach(el => {
          (el as HTMLElement).classList.remove('tour-highlight', 'mobile-tour-highlight');
          (el as HTMLElement).style.zIndex = '';
          (el as HTMLElement).style.position = '';
        });
      }
      
      // Directly manipulate DOM to ensure navigation works during tour
      if (typeof document !== 'undefined' && navName) {
        // Make mobile navigation visible if on mobile
        if (isMobile) {
          // Style mobile navigation bar
          const mobileNav = document.querySelector('nav.nav-menu');
          if (mobileNav) {
            (mobileNav as HTMLElement).style.zIndex = '10001';
          }
          
          // Style mobile navigation items
          const navItem = document.querySelector(`[data-nav-mobile="${navName}"]`);
          if (navItem) {
            navItem.classList.add('mobile-tour-highlight');
            (navItem as HTMLElement).style.zIndex = '10002';
            (navItem as HTMLElement).style.position = 'relative';
          }
        } else {
          // Desktop navigation highlighting
          const desktopItem = document.querySelector(`[data-nav="${navName}"]`);
          if (desktopItem) {
            desktopItem.classList.add('tour-highlight');
            (desktopItem as HTMLElement).style.zIndex = '10002';
            (desktopItem as HTMLElement).style.position = 'relative';
          }
        }
      }
    };
    
    window.addEventListener('tour-highlight-nav', handleTourHighlight as EventListener);
    return () => {
      window.removeEventListener('tour-highlight-nav', handleTourHighlight as EventListener);
    };
  }, []);
  
  return null; // This is a utility component with no UI
} 