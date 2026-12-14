import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  isNotificationSupported,
  getNotificationPermission,
  requestNotificationPermission,
  initializeFCM,
  refreshFCMTokenIfNeeded,
  setupForegroundMessageListener
} from '@/lib/fcm';
import type {
  NotificationPermissionStatus,
  NotificationPreferences,
  FCMInitResult,
  UseNotificationsReturn
} from '@/types/notifications';
import logger from '@/utils/logger';

export const useNotifications = (autoInitialize: boolean = false): UseNotificationsReturn => {
  const { user } = useAuth();
  
  // State
  const [permission, setPermission] = useState<NotificationPermissionStatus>('default');
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    dailyReminders: true,
    enabled: true
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasAutoInitialized, setHasAutoInitialized] = useState(false);

  // Computed values
  const isSupported = isNotificationSupported();
  const canShowNotifications = permission === 'granted' && isSupported;
  const hasValidToken = fcmToken !== null && typeof fcmToken === 'string' && fcmToken.length > 0;

  // Check if user has explicitly disabled notifications
  const isExplicitlyDisabled = preferences.enabled === false;

  // Load existing token and preferences
  const loadNotificationData = useCallback(async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      setError(null);

      const token = await user.getIdToken();
      const response = await fetch('/api/notifications/token', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setFcmToken(data.fcmToken);
        setPreferences(data.preferences || { dailyReminders: true, enabled: true });
        logger.info('Notification data loaded successfully', { context: 'useNotifications' });
      } else {
        logger.error('Failed to load notification data', new Error(`HTTP ${response.status}`), { context: 'useNotifications' });
      }
    } catch (err) {
      logger.error('Error loading notification data', err as Error, { context: 'useNotifications' });
      setError('Failed to load notification settings');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Auto-initialize notifications for new users
  const autoInitializeNotifications = useCallback(async () => {
    if (!user || !autoInitialize || hasAutoInitialized || !isSupported) return;
    
    // Don't auto-initialize if user has explicitly disabled notifications
    if (isExplicitlyDisabled) {
      logger.info('Skipping auto-initialization - user has disabled notifications', { context: 'useNotifications' });
      return;
    }

    // Don't auto-initialize if permission was already denied
    if (permission === 'denied') {
      logger.info('Skipping auto-initialization - permission denied', { context: 'useNotifications' });
      return;
    }

    // Don't auto-initialize if already has valid token
    if (hasValidToken) {
      logger.info('Skipping auto-initialization - already has valid token', { context: 'useNotifications' });
      return;
    }

    try {
      setHasAutoInitialized(true);
      logger.info('Auto-initializing notifications for new user', { context: 'useNotifications' });
      
      // Small delay to avoid overwhelming new users
      setTimeout(async () => {
        try {
          const authToken = await user.getIdToken();
          const result = await initializeFCM(user.uid, authToken);
          if (result.success) {
            logger.info('Auto-initialization successful', { context: 'useNotifications' });
          } else {
            logger.info('Auto-initialization declined or failed', { 
              context: 'useNotifications', 
              error: result.error 
            });
          }
        } catch (error) {
          logger.error('Failed to get auth token for auto-initialization', error as Error, { context: 'useNotifications' });
        }
      }, 2000); // 2 second delay
      
    } catch (err) {
      logger.error('Error during auto-initialization', err as Error, { context: 'useNotifications' });
    }
  }, [user, autoInitialize, hasAutoInitialized, isSupported, isExplicitlyDisabled, permission, hasValidToken]);

  // Request notification permission
  const requestPermission = useCallback(async (): Promise<NotificationPermissionStatus> => {
    try {
      setError(null);
      const newPermission = await requestNotificationPermission();
      setPermission(newPermission);
      logger.info(`Notification permission: ${newPermission}`, { context: 'useNotifications' });
      return newPermission;
    } catch (err) {
      const errorMessage = 'Failed to request notification permission';
      logger.error(errorMessage, err as Error, { context: 'useNotifications' });
      setError(errorMessage);
      return 'denied';
    }
  }, []);

  // Initialize FCM (request permission + get token + save to Firestore)
  const initializeFCMForUser = useCallback(async (): Promise<FCMInitResult> => {
    if (!user) {
      return {
        success: false,
        permission: 'denied',
        error: 'User not authenticated'
      };
    }

    try {
      setIsLoading(true);
      setError(null);

      // Get user auth token
      const authToken = await user.getIdToken();
      const result = await initializeFCM(user.uid, authToken);
      
      setPermission(result.permission);
      
      if (result.success && result.token) {
        setFcmToken(result.token);
        // Ensure preferences show notifications as enabled
        setPreferences(prev => ({ ...prev, enabled: true }));
        logger.info('FCM initialized successfully', { context: 'useNotifications' });
      } else {
        setError(result.error || 'Failed to initialize notifications');
        logger.error('FCM initialization failed', new Error(result.error), { context: 'useNotifications' });
      }

      return result;
    } catch (err) {
      const errorMessage = 'Failed to initialize notifications';
      logger.error(errorMessage, err as Error, { context: 'useNotifications' });
      setError(errorMessage);
      return {
        success: false,
        permission: getNotificationPermission(),
        error: errorMessage
      };
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Update notification preferences
  const updatePreferences = useCallback(async (newPreferences: Partial<NotificationPreferences>): Promise<boolean> => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      setIsLoading(true);
      setError(null);

      const token = await user.getIdToken();
      const response = await fetch('/api/notifications/preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newPreferences)
      });

      if (response.ok) {
        setPreferences(prev => ({ ...prev, ...newPreferences }));
        logger.info('Notification preferences updated', { context: 'useNotifications', preferences: newPreferences });
        return true;
      } else {
        const errorMessage = 'Failed to update notification preferences';
        logger.error(errorMessage, new Error(`HTTP ${response.status}`), { context: 'useNotifications' });
        setError(errorMessage);
        return false;
      }
    } catch (err) {
      const errorMessage = 'Failed to update notification preferences';
      logger.error(errorMessage, err as Error, { context: 'useNotifications' });
      setError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Disable notifications (user opt-out)
  const disableNotifications = useCallback(async (): Promise<boolean> => {
    const success = await updatePreferences({ enabled: false });
    if (success) {
      logger.info('Notifications disabled by user', { context: 'useNotifications' });
    }
    return success;
  }, [updatePreferences]);

  // Enable notifications (user opt-in)
  const enableNotifications = useCallback(async (): Promise<FCMInitResult> => {
    // First update preferences to show user wants notifications
    await updatePreferences({ enabled: true });
    
    // Then initialize FCM
    return await initializeFCMForUser();
  }, [updatePreferences, initializeFCMForUser]);

  // Refresh FCM token
  const refreshToken = useCallback(async (): Promise<string | null> => {
    if (!user) {
      setError('User not authenticated');
      return null;
    }

    try {
      setError(null);
      const authToken = await user.getIdToken();
      const newToken = await refreshFCMTokenIfNeeded(user.uid, authToken, fcmToken || undefined);
      
      if (newToken && newToken !== fcmToken) {
        setFcmToken(newToken);
        logger.info('FCM token refreshed', { context: 'useNotifications' });
      }
      
      return newToken;
    } catch (err) {
      const errorMessage = 'Failed to refresh notification token';
      logger.error(errorMessage, err as Error, { context: 'useNotifications' });
      setError(errorMessage);
      return null;
    }
  }, [user, fcmToken]);

  // Initialize permission state on mount
  useEffect(() => {
    if (isSupported) {
      setPermission(getNotificationPermission());
    }
  }, [isSupported]);

  // Load notification data when user changes
  useEffect(() => {
    if (user) {
      loadNotificationData();
    } else {
      // Reset state when user logs out
      setFcmToken(null);
      setPreferences({ dailyReminders: true, enabled: true });
      setError(null);
      setHasAutoInitialized(false);
    }
  }, [user, loadNotificationData]);

  // Auto-initialize after loading data
  useEffect(() => {
    if (user && !isLoading && autoInitialize) {
      autoInitializeNotifications();
    }
  }, [user, isLoading, autoInitialize, autoInitializeNotifications]);

  // Setup foreground message listener
  useEffect(() => {
    if (canShowNotifications) {
      console.log('[FCM Debug] Setting up foreground message listener');
      
      let unsubscribe: (() => void) | null = null;
      
      const setupListener = async () => {
        try {
          unsubscribe = await setupForegroundMessageListener((payload) => {
            console.log('[FCM Debug] *** FOREGROUND MESSAGE RECEIVED ***');
            console.log('[FCM Debug] Payload:', payload);
            console.log('[FCM Debug] Document focused:', document.hasFocus());
            console.log('[FCM Debug] Document visibility:', document.visibilityState);
            
            logger.info('Foreground notification received', { context: 'useNotifications', payload });
            
            // [2025-06-22] DISABLE foreground notifications to prevent duplicates
            // The service worker should handle ALL notifications (both foreground and background)
            console.log('[FCM Debug] Foreground message received but NOT showing notification (service worker handles all notifications)');
            
            if (false) { // Disabled to prevent duplicates
              const title = payload.notification?.title || 'Emotionally Empowered';
              const body = payload.notification?.body || 'You have a new notification';
              
              console.log('[FCM Debug] Creating notification with title:', title, 'body:', body);
              
              const notification = new Notification(title, {
                body: body,
                icon: '/favicon.ico',
                tag: payload.data?.type === 'daily_reminder' ? 'daily-reminder' : 'foreground-notification',
                silent: false,
                data: payload.data || {}
              });

              // Handle notification click
              notification.onclick = () => {
                console.log('[FCM Debug] Notification clicked');
                window.focus();
                notification.close();
                
                // Handle click tracking if available
                if (payload.data?.clickTrackingUrl) {
                  window.open(payload.data.clickTrackingUrl, '_self');
                } else if (payload.data?.notificationId && payload.data?.userId) {
                  const clickTrackingUrl = `/api/notifications/track-click?id=${payload.data.notificationId}&uid=${payload.data.userId}`;
                  window.open(clickTrackingUrl, '_self');
                }
              };

              // Auto-close after 10 seconds
              setTimeout(() => {
                notification.close();
              }, 10000);
              
              console.log('[FCM Debug] Notification created and should be visible now');
              logger.info('Foreground notification displayed', { context: 'useNotifications', title, body });
            } else {
              console.log('[FCM Debug] Cannot show notification - permission:', Notification.permission, 'window.Notification exists:', 'Notification' in window);
            }
          });
        } catch (error) {
          logger.error('Failed to setup foreground message listener', error as Error, { context: 'useNotifications' });
        }
      };
      
      setupListener();

      return () => {
        if (unsubscribe) {
          unsubscribe();
        }
      };
    } else {
      console.log('[FCM Debug] Not setting up foreground listener - canShowNotifications:', canShowNotifications);
    }
  }, [canShowNotifications]);

  // Periodically refresh token (every 24 hours)
  useEffect(() => {
    if (hasValidToken && user && !isExplicitlyDisabled) {
      const interval = setInterval(() => {
        refreshToken();
      }, 24 * 60 * 60 * 1000); // 24 hours

      return () => clearInterval(interval);
    }
  }, [hasValidToken, user, isExplicitlyDisabled, refreshToken]);

  return {
    // State
    permission,
    fcmToken,
    preferences,
    isSupported,
    isLoading,
    error,
    
    // Actions
    requestPermission,
    initializeFCM: initializeFCMForUser,
    updatePreferences,
    refreshToken,
    disableNotifications,
    enableNotifications,
    
    // Utilities
    canShowNotifications: canShowNotifications && !isExplicitlyDisabled,
    hasValidToken: hasValidToken && !isExplicitlyDisabled
  };
}; 