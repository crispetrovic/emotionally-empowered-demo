import { getToken, onMessage } from 'firebase/messaging';
import { messaging, getMessagingInstance } from '@/lib/firebase';
import { getFirebaseConfig } from '@/utils/firebase-helpers';
import logger from '@/utils/logger';

// Get VAPID key from environment with safety checks
const getVapidKey = () => {
  const config = getFirebaseConfig();
  const vapidKey = config.vapidKey;
  
  // Log environment info for debugging
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  logger.debug(`VAPID key check - Environment: ${env}, Has key: ${!!vapidKey}`, { context: 'FCM' });
  
  return vapidKey;
};

// Check if FCM should be enabled for this environment
const isFCMEnabled = (): boolean => {
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  const vapidKey = getVapidKey();
  
  // Only enable FCM if we have a VAPID key
  // This prevents errors in dev environments without notification setup
  if (!vapidKey) {
    logger.info(`FCM disabled - No VAPID key in ${env} environment`, { context: 'FCM' });
    return false;
  }
  
  return true;
};

// Check if we're on iOS Safari
const isIOSSafari = (): boolean => {
  if (typeof window === 'undefined') return false;
  const userAgent = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(userAgent);
  const isSafari = /Safari/.test(userAgent) && !/Chrome|CriOS|FxiOS/.test(userAgent);
  return isIOS && isSafari;
};

// Check if notifications are supported
export const isNotificationSupported = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  // Basic support check
  const hasBasicSupport = 'Notification' in window && 'serviceWorker' in navigator;
  
  // iOS Safari specific checks
  if (isIOSSafari()) {
    // iOS Safari requires iOS 16.4+ for web push notifications
    const match = navigator.userAgent.match(/OS (\d+)_(\d+)/);
    if (match) {
      const majorVersion = parseInt(match[1]);
      const minorVersion = parseInt(match[2]);
      
      // iOS 16.4+ required
      if (majorVersion < 16 || (majorVersion === 16 && minorVersion < 4)) {
        logger.info(`iOS Safari notifications not supported on iOS ${majorVersion}.${minorVersion} (requires 16.4+)`, { context: 'FCM' });
        return false;
      }
    }
  }
  
  return hasBasicSupport;
};

// Get current notification permission status
export const getNotificationPermission = (): NotificationPermission => {
  if (!isNotificationSupported()) return 'denied';
  return Notification.permission;
};

// Request notification permission from user
export const requestNotificationPermission = async (): Promise<NotificationPermission> => {
  if (!isNotificationSupported()) {
    logger.warn('Notifications not supported in this browser', { context: 'FCM' });
    return 'denied';
  }

  try {
    // iOS Safari specific handling
    if (isIOSSafari()) {
      logger.info('Requesting notification permission on iOS Safari', { 
        context: 'FCM',
        userAgent: navigator.userAgent,
        hasNotification: 'Notification' in window,
        hasServiceWorker: 'serviceWorker' in navigator,
        currentPermission: Notification.permission,
        documentFocus: document.hasFocus(),
        documentVisibility: document.visibilityState,
        isStandalone: (window.navigator as any).standalone,
        displayMode: window.matchMedia('(display-mode: standalone)').matches ? 'standalone' : 'browser'
      });
      
      // Check if running as PWA (standalone mode)
      const isStandalone = (window.navigator as any).standalone || 
                          window.matchMedia('(display-mode: standalone)').matches;
      
      if (!isStandalone) {
        logger.warn('iOS Safari: Not running in standalone mode - this may prevent notifications', { context: 'FCM' });
      }
    }

    // Check current permission before requesting
    const currentPermission = Notification.permission;
    logger.info(`Current permission before request: ${currentPermission}`, { context: 'FCM' });

    if (currentPermission === 'granted') {
      return 'granted';
    }

    if (currentPermission === 'denied') {
      logger.info('Permission already denied - cannot request again', { context: 'FCM' });
      return 'denied';
    }

    // Request permission
    logger.info('Calling Notification.requestPermission()', { context: 'FCM' });
    const permission = await Notification.requestPermission();
    logger.info(`Notification permission result: ${permission}`, { context: 'FCM' });
    
    // iOS Safari specific logging
    if (isIOSSafari()) {
      logger.info('iOS Safari permission request completed', { 
        context: 'FCM',
        result: permission,
        wasStandalone: (window.navigator as any).standalone || window.matchMedia('(display-mode: standalone)').matches
      });
      
      if (permission === 'denied') {
        logger.info('iOS Safari notification permission denied - common reasons: not in standalone mode, insufficient user engagement, or user declined', { context: 'FCM' });
      }
    }
    
    return permission;
  } catch (error) {
    logger.error('Error requesting notification permission', error as Error, { context: 'FCM' });
    
    // iOS Safari specific error handling
    if (isIOSSafari()) {
      logger.error('iOS Safari permission error details', error as Error, { 
        context: 'FCM',
        errorName: (error as Error).name,
        errorMessage: (error as Error).message,
        isStandalone: (window.navigator as any).standalone || window.matchMedia('(display-mode: standalone)').matches
      });
    }
    
    return 'denied';
  }
};

// Register service worker
export const registerServiceWorker = async (): Promise<ServiceWorkerRegistration | null> => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    logger.warn('Service Worker not supported', { context: 'FCM' });
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    logger.info('Service Worker registered successfully', { context: 'FCM' });
    
    // Send Firebase config to service worker
    const config = getFirebaseConfig();
    const firebaseConfig = {
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      storageBucket: config.storageBucket,
      messagingSenderId: config.messagingSenderId,
      appId: config.appId
    };
    
    logger.info('Sending Firebase config to service worker', { 
      context: 'FCM', 
      projectId: config.projectId,
      messagingSenderId: config.messagingSenderId 
    });
    
    // Send config to service worker - try multiple ways to ensure it gets there
    const sendConfig = () => {
      const message = {
        type: 'FIREBASE_CONFIG',
        config: firebaseConfig
      };
      
      // Send to active service worker
      if (registration.active) {
        registration.active.postMessage(message);
        logger.info('Config sent to active service worker', { context: 'FCM' });
      }
      
      // Send to installing service worker
      if (registration.installing) {
        registration.installing.postMessage(message);
        logger.info('Config sent to installing service worker', { context: 'FCM' });
      }
      
      // Send to waiting service worker
      if (registration.waiting) {
        registration.waiting.postMessage(message);
        logger.info('Config sent to waiting service worker', { context: 'FCM' });
      }
    };
    
    // Send config immediately
    sendConfig();
    
    // Also send config when service worker becomes active
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      if (newWorker) {
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'activated') {
            logger.info('Service worker activated, sending config', { context: 'FCM' });
            sendConfig();
          }
        });
      }
    });
    
    return registration;
  } catch (error) {
    logger.error('Service Worker registration failed', error as Error, { context: 'FCM' });
    return null;
  }
};

// Wait for service worker to be active and ready
const waitForActiveServiceWorker = async (registration: ServiceWorkerRegistration): Promise<ServiceWorker | null> => {
  return new Promise((resolve) => {
    // If already active, resolve immediately
    if (registration.active) {
      logger.info('Service worker already active', { context: 'FCM' });
      resolve(registration.active);
      return;
    }
    
    // If installing, wait for it to become active
    if (registration.installing) {
      logger.info('Waiting for service worker to become active', { context: 'FCM' });
      registration.installing.addEventListener('statechange', function() {
        if (this.state === 'activated') {
          logger.info('Service worker became active', { context: 'FCM' });
          resolve(registration.active);
        }
      });
      return;
    }
    
    // If waiting, activate it
    if (registration.waiting) {
      logger.info('Service worker waiting, activating', { context: 'FCM' });
      registration.waiting.addEventListener('statechange', function() {
        if (this.state === 'activated') {
          logger.info('Waiting service worker became active', { context: 'FCM' });
          resolve(registration.active);
        }
      });
      return;
    }
    
    // Fallback timeout
    setTimeout(() => {
      logger.warn('Service worker activation timeout, proceeding anyway', { context: 'FCM' });
      resolve(registration.active);
    }, 5000); // 5 second timeout
  });
};

// Get FCM token
export const getFCMToken = async (): Promise<string | null> => {
  // Get messaging instance (ensures it's properly initialized)
  const messagingInstance = await getMessagingInstance();
  if (!messagingInstance) {
    logger.warn('Firebase messaging not initialized or not supported', { context: 'FCM' });
    return null;
  }

  if (!isNotificationSupported()) {
    logger.warn('Notifications not supported', { context: 'FCM' });
    return null;
  }

  try {
    logger.info('Starting FCM token generation', { 
      context: 'FCM',
      isIOSSafari: isIOSSafari(),
      permission: Notification.permission
    });

    // Ensure service worker is registered first
    const registration = await registerServiceWorker();
    if (!registration) {
      logger.error('Failed to register service worker for FCM', undefined, { context: 'FCM' });
      return null;
    }

    // Wait for service worker to be fully active
    logger.info('Waiting for service worker to be active', { context: 'FCM' });
    const activeWorker = await waitForActiveServiceWorker(registration);
    if (!activeWorker) {
      logger.error('Service worker never became active', undefined, { context: 'FCM' });
      return null;
    }

    logger.info('Service worker is active, getting VAPID key', { context: 'FCM' });

    const vapidKey = getVapidKey();
    if (!vapidKey) {
      logger.error('VAPID key not found in configuration', undefined, { context: 'FCM' });
      return null;
    }

    logger.info('VAPID key found, requesting FCM token', { 
      context: 'FCM',
      vapidKeyLength: vapidKey.length,
      registrationScope: registration.scope,
      activeWorkerState: activeWorker.state
    });

    // Add a small delay to ensure service worker is fully ready
    await new Promise(resolve => setTimeout(resolve, 500));

    const token = await getToken(messagingInstance, {
      vapidKey,
      serviceWorkerRegistration: registration
    });

    if (token) {
      logger.info('FCM token generated successfully', { 
        context: 'FCM',
        tokenLength: token.length,
        tokenPreview: token.substring(0, 20) + '...'
      });
      return token;
    } else {
      logger.warn('No FCM token available - this often happens on iOS Safari without proper permissions', { 
        context: 'FCM',
        isIOSSafari: isIOSSafari(),
        permission: Notification.permission
      });
      return null;
    }
  } catch (error) {
    logger.error('Error getting FCM token', error as Error, { 
      context: 'FCM',
      isIOSSafari: isIOSSafari(),
      permission: Notification.permission,
      errorName: (error as Error).name,
      errorMessage: (error as Error).message
    });
    return null;
  }
};

// Save FCM token to Firestore via API
export const saveFCMToken = async (token: string, userId: string, userAuthToken: string): Promise<boolean> => {
  try {
    const response = await fetch('/api/notifications/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAuthToken}`
      },
      body: JSON.stringify({
        token,
        userId
      })
    });

    if (response.ok) {
      logger.info('FCM token saved successfully', { context: 'FCM' });
      return true;
    } else {
      const errorData = await response.json();
      logger.error('Failed to save FCM token', new Error(errorData.error || 'Unknown error'), { context: 'FCM' });
      return false;
    }
  } catch (error) {
    logger.error('Error saving FCM token', error as Error, { context: 'FCM' });
    return false;
  }
};

// Initialize FCM for a user (request permission, get token, save to Firestore)
export const initializeFCM = async (userId: string, userAuthToken: string): Promise<{
  success: boolean;
  token?: string;
  permission: NotificationPermission;
  error?: string;
}> => {
  try {
    // Check if FCM is enabled for this environment
    if (!isFCMEnabled()) {
      return {
        success: false,
        permission: 'denied',
        error: 'FCM not enabled in this environment'
      };
    }

    // Check if notifications are supported
    if (!isNotificationSupported()) {
      return {
        success: false,
        permission: 'denied',
        error: 'Notifications not supported in this browser'
      };
    }

    // Request permission
    const permission = await requestNotificationPermission();
    
    if (permission !== 'granted') {
      return {
        success: false,
        permission,
        error: 'Notification permission not granted'
      };
    }

    // Get FCM token
    const token = await getFCMToken();
    
    if (!token) {
      return {
        success: false,
        permission,
        error: 'Failed to get FCM token'
      };
    }

    // Save token to Firestore
    const saved = await saveFCMToken(token, userId, userAuthToken);
    
    if (!saved) {
      return {
        success: false,
        permission,
        token,
        error: 'Failed to save FCM token'
      };
    }

    logger.info('FCM initialization completed successfully', { context: 'FCM' });
    return {
      success: true,
      permission,
      token
    };
  } catch (error) {
    logger.error('Error initializing FCM', error as Error, { context: 'FCM' });
    return {
      success: false,
      permission: getNotificationPermission(),
      error: (error as Error).message
    };
  }
};

// Setup foreground message listener
export const setupForegroundMessageListener = async (
  onMessageReceived: (payload: any) => void
) => {
  // Get messaging instance (ensures it's properly initialized)
  const messagingInstance = await getMessagingInstance();
  if (!messagingInstance) {
    logger.warn('Firebase messaging not initialized for foreground listener', { context: 'FCM' });
    return () => {};
  }

  const unsubscribe = onMessage(messagingInstance, (payload) => {
    logger.info('Foreground message received', { context: 'FCM', payload });
    onMessageReceived(payload);
  });

  return unsubscribe;
};

// Check if FCM token needs refresh and update if necessary
export const refreshFCMTokenIfNeeded = async (userId: string, userAuthToken: string, currentToken?: string): Promise<string | null> => {
  try {
    const newToken = await getFCMToken();
    
    if (!newToken) {
      logger.warn('Could not get new FCM token during refresh', { context: 'FCM' });
      return null;
    }

    // If token has changed, save the new one
    if (newToken !== currentToken) {
      const saved = await saveFCMToken(newToken, userId, userAuthToken);
      if (saved) {
        logger.info('FCM token refreshed and saved', { context: 'FCM' });
        return newToken;
      }
    }

    return newToken;
  } catch (error) {
    logger.error('Error refreshing FCM token', error as Error, { context: 'FCM' });
    return null;
  }
}; 