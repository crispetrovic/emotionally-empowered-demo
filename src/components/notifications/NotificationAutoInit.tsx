'use client';

import { useEffect } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuth } from '@/context/AuthContext';
import logger from '@/utils/logger';

/**
 * Component that automatically initializes notifications for new users
 * Should be placed in the main layout or app component
 */
export default function NotificationAutoInit() {
  const { user } = useAuth();
  const { 
    permission, 
    preferences, 
    canShowNotifications, 
    hasValidToken,
    isSupported 
  } = useNotifications(true); // Enable auto-initialization

  useEffect(() => {
    if (user && isSupported) {
      logger.info('NotificationAutoInit: User authenticated, checking notification status', {
        context: 'NotificationAutoInit',
        permission,
        enabled: preferences.enabled,
        canShow: canShowNotifications,
        hasToken: hasValidToken
      });
    }
  }, [user, permission, preferences.enabled, canShowNotifications, hasValidToken, isSupported]);

  // This component doesn't render anything - it just handles auto-initialization
  return null;
} 