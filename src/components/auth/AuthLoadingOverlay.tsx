'use client';

import { useEffect, useState } from 'react';
import LoadingHeart from '@/components/ui/LoadingHeart';
import logger from '@/utils/logger';
import { isSignInHandoffActive } from '@/lib/auth/signInHandoff';

/**
 * A persistent loading overlay for authentication flows
 * This stays visible during redirects by using localStorage
 */
const AuthLoadingOverlay = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [message, setMessage] = useState('');
  
  useEffect(() => {
    // Helper function to clear stale loading states
    const clearStaleLoadingState = () => {
      try {
        localStorage.removeItem('auth_loading_state');
      } catch (e) {
        // Ignore localStorage errors
      }
    };

    // Check if we're in a loading state from localStorage
    const loadingState = localStorage.getItem('auth_loading_state');
    if (loadingState) {
      try {
        const { visible, msg, timestamp } = JSON.parse(loadingState);
        
        // Only use loading state if it's recent (within 30 seconds)
        // This is a shorter timeout to prevent UI getting stuck
        if (visible && Date.now() - timestamp < 30000) {
          setIsVisible(visible);
          setMessage(msg || 'Loading...');
          
          // Safety timeout - automatically hide the loading state after 30 seconds
          // This prevents the UI from getting stuck if something goes wrong
          setTimeout(() => {
            setIsVisible(false);
            clearStaleLoadingState();
          }, 30000 - (Date.now() - timestamp));
        } else {
          // Clear stale loading state
          clearStaleLoadingState();
        }
      } catch (e) {
        clearStaleLoadingState();
      }
    }
    
    // Listen for custom events to show/hide the overlay
    const showHandler = (e: CustomEvent) => {
      // Prevent creating multiple overlays for the same message
      // If we already have this message showing, don't trigger another one
      if (isVisible && message === (e.detail?.message || 'Loading...')) {
        logger.debug('[AUTH] Loading overlay already showing', { message });
        return;
      }
      
      setIsVisible(true);
      setMessage(e.detail?.message || 'Loading...');
      
      // Store in localStorage to persist across page navigations
      localStorage.setItem('auth_loading_state', JSON.stringify({
        visible: true,
        msg: e.detail?.message || 'Loading...',
        timestamp: Date.now()
      }));
    };
    
    const hideHandler = () => {
      setIsVisible(false);
      clearStaleLoadingState();
    };
    
    // TypeScript handling for CustomEvent
    window.addEventListener('auth:loading:show', showHandler as EventListener);
    window.addEventListener('auth:loading:hide', hideHandler);
    
    // Check URL parameters for auth flow
    const url = new URL(window.location.href);
    
    // Show loading overlay during OAuth callback processing
    if (url.searchParams.has('code') && url.pathname.includes('/api/auth/google/callback')) {
      showHandler(new CustomEvent('auth:loading:show', { 
        detail: { message: 'Signing you in...' } 
      }) as CustomEvent);
    }
    
    // Don't show loading overlay on signin or error pages,
    // except while the Google sign-in handoff is still finishing
    if (url.searchParams.has('error') || (url.pathname === '/signin' && !isSignInHandoffActive())) {
      hideHandler();
    }
    
    // Setup a route change event detector
    const handleRouteChange = () => {
      // Check if we're on signin page after a route change
      if (window.location.pathname === '/signin') {
        hideHandler();
      }
    };
    
    // Try to listen for route changes in Next.js
    if (typeof window !== 'undefined') {
      window.addEventListener('popstate', handleRouteChange);
    }
    
    return () => {
      window.removeEventListener('auth:loading:show', showHandler as EventListener);
      window.removeEventListener('auth:loading:hide', hideHandler);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, [isVisible, message]); // Add these as dependencies to properly detect current state
  
  if (!isVisible) return null;
  
  // Use the existing LoadingHeart component with a semi-transparent background
  return (
    <div className="fixed inset-0 bg-white bg-opacity-90 flex items-center justify-center z-50">
      <div className="text-center">
        <LoadingHeart message={message} />
      </div>
    </div>
  );
};

export default AuthLoadingOverlay; 