// Import Firebase scripts for messaging
importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging-compat.js');

console.log('[firebase-messaging-sw.js] Service worker loaded');

// Initialize Firebase in the service worker
// This will be populated by the client when the service worker is registered
let firebaseConfig = null;
let messaging = null;

// [2025-06-22] Track processed messages to prevent duplicates between onBackgroundMessage and push handlers
let lastProcessedMessage = null;
let processingMessage = false; // Flag to prevent simultaneous processing

// Track if we should log push events for debugging
let pushLoggingEnabled = false;

// Listen for messages from the main thread to receive Firebase config
self.addEventListener('message', function(event) {
  console.log('[firebase-messaging-sw.js] Received message:', event.data);
  
  if (event.data && event.data.type === 'START_PUSH_LOGGING') {
    pushLoggingEnabled = true;
    console.log('[firebase-messaging-sw.js] Push event logging enabled');
    return;
  }
  
  // [2025-06-22] Handle health check requests
  if (event.data && event.data.type === 'HEALTH_CHECK') {
    console.log('[firebase-messaging-sw.js] Health check requested');
    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage({
        type: 'HEALTH_RESPONSE',
        status: 'healthy',
        timestamp: Date.now(),
        version: '#7312',
        firebaseInitialized: !!messaging,
        lastProcessedMessage: lastProcessedMessage ? lastProcessedMessage.timestamp : null
      });
    }
    return;
  }
  
  if (event.data && event.data.type === 'FIREBASE_CONFIG') {
    firebaseConfig = event.data.config;
    console.log('[firebase-messaging-sw.js] Received Firebase config:', firebaseConfig);
    
    if (firebaseConfig && !firebase.apps.length) {
      try {
        firebase.initializeApp(firebaseConfig);
        messaging = firebase.messaging();
        console.log('[firebase-messaging-sw.js] Firebase initialized with real config');
        
        // Set up background message handler
        messaging.onBackgroundMessage(function(payload) {
          console.log('[firebase-messaging-sw.js] Received background message:', payload);
          
          // [2025-06-22] Set processing flag immediately to prevent race conditions
          const messageId = JSON.stringify(payload);
          const now = Date.now();
          
          if (processingMessage) {
            console.log('[firebase-messaging-sw.js] Already processing a message, skipping onBackgroundMessage');
            return;
          }
          
          processingMessage = true;
          lastProcessedMessage = {
            id: messageId,
            timestamp: now
          };
          console.log('[firebase-messaging-sw.js] onBackgroundMessage processing started at', now);
          
          // Customize notification here - use simple options that work
          const notificationTitle = payload.notification?.title || 'Emotionally Empowered';
          
          // Use consistent tag for daily reminders to prevent duplicates
          let notificationTag = 'fcm-notification-' + Date.now();
          if (payload.data?.type === 'daily_reminder' || payload.data?.type === 'scheduled_daily') {
            // Use consistent tag for daily reminders so they replace each other
            const now = new Date();
            const timeOfDay = now.getHours() < 12 ? 'morning' : 'evening';
            notificationTag = `daily-reminder-${timeOfDay}`;
          }
          
          const notificationOptions = {
            body: payload.notification?.body || 'You have a new notification',
            icon: '/favicon.ico',
            tag: notificationTag,
            silent: false,
            vibrate: [200, 100, 200], // Vibrate on mobile
            data: payload.data || {}, // Need data for click tracking
            renotify: false, // Don't re-alert for replaced notifications
            requireInteraction: false // Don't require user interaction to dismiss
          };

          console.log('[firebase-messaging-sw.js] Showing notification:', notificationTitle, notificationOptions);
          
          // [2025-06-22] Use async/await pattern for better error handling
          return self.registration.showNotification(notificationTitle, notificationOptions)
            .then(() => {
              console.log('[firebase-messaging-sw.js] Background notification shown successfully');
              // Clear processing flag after successful notification
              setTimeout(() => {
                processingMessage = false;
                console.log('[firebase-messaging-sw.js] onBackgroundMessage processing completed');
              }, 100);
            })
            .catch((error) => {
              console.error('[firebase-messaging-sw.js] Error showing background notification:', error);
              // Clear processing flag even on error
              setTimeout(() => {
                processingMessage = false;
                console.log('[firebase-messaging-sw.js] onBackgroundMessage processing completed (with error)');
              }, 100);
            });
        });
        
      } catch (error) {
        console.error('[firebase-messaging-sw.js] Error initializing Firebase:', error);
      }
    }
  }
});

// Fallback initialization (in case config message doesn't arrive)
// This should be replaced when the real config arrives
console.log('[firebase-messaging-sw.js] Setting up fallback initialization');

// Only initialize with fallback if no apps exist yet
if (!firebase.apps.length) {
  const fallbackConfig = {
    apiKey: "fallback-api-key",
    authDomain: "fallback-auth-domain",
    projectId: "fallback-project-id",
    storageBucket: "fallback-storage-bucket",
    messagingSenderId: "fallback-messaging-sender-id",
    appId: "fallback-app-id"
  };
  
  try {
    firebase.initializeApp(fallbackConfig);
    messaging = firebase.messaging();
    console.log('[firebase-messaging-sw.js] Initialized with fallback config (will be replaced)');
  } catch (error) {
    console.error('[firebase-messaging-sw.js] Error with fallback initialization:', error);
  }
}

// Handle notification clicks
self.addEventListener('notificationclick', function(event) {
  console.log('[firebase-messaging-sw.js] Notification click received:', event);
  console.log('[firebase-messaging-sw.js] Full notification object:', event.notification);
  console.log('[firebase-messaging-sw.js] Notification tag:', event.notification.tag);
  console.log('[firebase-messaging-sw.js] Notification data:', event.notification.data);

  event.notification.close();

  if (event.action === 'dismiss') {
    console.log('[firebase-messaging-sw.js] Notification dismissed');
    return;
  }

  console.log('[firebase-messaging-sw.js] Opening app...');

  // [2025-06-25] Phase 2 Fix: Enhanced iOS email tracking logging
  const notificationData = event.notification.data || {};
  console.log('[firebase-messaging-sw.js] Parsed notification data:', notificationData);
  console.log('[firebase-messaging-sw.js] Available data keys:', Object.keys(notificationData));
  console.log('[firebase-messaging-sw.js] User email in payload:', notificationData.userEmail || 'not found');
  console.log('[firebase-messaging-sw.js] User ID in payload:', notificationData.userId || 'not found');
  
  if (notificationData.clickTrackingUrl) {
    console.log('[firebase-messaging-sw.js] Found click tracking URL:', notificationData.clickTrackingUrl);
    
    // Build full URL if it's a relative path
    let fullClickTrackingUrl = notificationData.clickTrackingUrl;
    if (fullClickTrackingUrl.startsWith('/')) {
      fullClickTrackingUrl = `${self.location.origin}${fullClickTrackingUrl}`;
    }
    console.log('[firebase-messaging-sw.js] Full click tracking URL:', fullClickTrackingUrl);
    
    // Open the click tracking URL which will redirect to the app
    event.waitUntil(
      clients.openWindow(fullClickTrackingUrl)
    );
  } else if (notificationData.notificationId && notificationData.userId) {
    // [2025-06-25] iOS Email Fix: Build click tracking URL with email if available
    let clickTrackingUrl = `${self.location.origin}/api/notifications/track-click?id=${notificationData.notificationId}&uid=${notificationData.userId}`;
    
    // Add email parameter if available in notification data
    if (notificationData.userEmail) {
      clickTrackingUrl += `&email=${encodeURIComponent(notificationData.userEmail)}`;
      console.log('[firebase-messaging-sw.js] Adding email to click tracking URL:', notificationData.userEmail);
    }
    
    console.log('[firebase-messaging-sw.js] Built click tracking URL with email:', clickTrackingUrl);
    
    event.waitUntil(
      clients.openWindow(clickTrackingUrl)
    );
  } else {
    console.log('[firebase-messaging-sw.js] No click tracking data found, opening app directly');
    
    // Fallback: open the app directly
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
        // If the app is already open, focus it
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            console.log('[firebase-messaging-sw.js] Focusing existing window');
            return client.focus();
          }
        }
        
        // If the app is not open, open it
        if (clients.openWindow) {
          console.log('[firebase-messaging-sw.js] Opening new window');
          return clients.openWindow('/home');
        }
      })
    );
  }
});

// Add install and activate event listeners for debugging
self.addEventListener('install', function(event) {
  console.log('[firebase-messaging-sw.js] Service worker installing');
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  console.log('[firebase-messaging-sw.js] Service worker activating');
  event.waitUntil(self.clients.claim());
});

// [2025-07-01] RESTORED: Push handler with iOS detection to prevent duplicates
// iOS uses onBackgroundMessage, Desktop uses push handler  
// This prevents iOS from processing messages twice while keeping desktop working
//
// [2025-06-21] Restored manual push event handler for Chrome compatibility
// This handles FCM messages when Firebase's onBackgroundMessage doesn't work

// iOS detection function - only detect actual iOS devices, not macOS
function isIOSDevice() {
  // Only check for actual iOS devices in user agent, remove macOS touchscreen detection
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

self.addEventListener('push', function(event) {
  // [2025-07-01] iOS Detection: Skip push handler on iOS to prevent duplicates
  if (isIOSDevice()) {
    console.log('[firebase-messaging-sw.js] iOS detected, skipping push handler (onBackgroundMessage will handle)');
    return;
  }
  
  console.log('[firebase-messaging-sw.js] *** PUSH EVENT START (Desktop) ***', {
    eventType: event.type,
    hasData: !!event.data,
    timestamp: Date.now(),
    eventId: Math.random().toString(36).substr(2, 9)
  });
  
  // [2025-06-22] CRITICAL: Always use event.waitUntil() to prevent service worker termination
  event.waitUntil(
    (async function() {
      try {
        // Send message to main thread if logging is enabled
        if (pushLoggingEnabled) {
          const clients = await self.clients.matchAll();
          clients.forEach(client => {
            client.postMessage({
              type: 'PUSH_EVENT_TEST',
              message: 'Push event received by service worker',
              hasData: !!event.data,
              timestamp: Date.now()
            });
          });
        }
        
        if (event.data) {
          console.log('[firebase-messaging-sw.js] Push data:', event.data.text());
          
          const payload = event.data.json();
          console.log('[firebase-messaging-sw.js] Parsed push payload:', payload);
          
          // Create a unique identifier for this message to prevent duplicates
          const messageId = JSON.stringify(payload);
          const now = Date.now();
          
          console.log('[firebase-messaging-sw.js] Push handler checking for duplicates:', {
            hasLastProcessed: !!lastProcessedMessage,
            messageId: messageId.substring(0, 50) + '...',
            timeDiff: lastProcessedMessage ? (now - lastProcessedMessage.timestamp) : 'N/A'
          });
          
          // [2025-06-22] Check for duplicates with a longer window but more precise matching
          if (lastProcessedMessage && 
              lastProcessedMessage.id === messageId && 
              (now - lastProcessedMessage.timestamp) < 10000) {
            console.log('[firebase-messaging-sw.js] Message already processed by onBackgroundMessage, skipping duplicate');
            return;
          }
          
          // If we have notification data, show it immediately
          if (payload.notification) {
            const notificationTitle = payload.notification.title || 'Emotionally Empowered';
            
            // Use consistent tag logic (same as onBackgroundMessage)
            let notificationTag = 'fcm-notification-' + Date.now();
            if (payload.data?.type === 'daily_reminder' || payload.data?.type === 'scheduled_daily') {
              const now = new Date();
              const timeOfDay = now.getHours() < 12 ? 'morning' : 'evening';
              notificationTag = `daily-reminder-${timeOfDay}`;
            }
            
            const notificationOptions = {
              body: payload.notification.body || 'You have a new notification',
              icon: '/favicon.ico',
              tag: notificationTag,
              silent: false,
              vibrate: [200, 100, 200], // Vibrate on mobile
              data: payload.data || {}, // Need data for click tracking
              renotify: false, // Don't re-alert for replaced notifications
              requireInteraction: false // Don't require user interaction to dismiss
            };
            
            console.log('[firebase-messaging-sw.js] Showing push notification (Desktop fallback):', notificationTitle, notificationOptions);
            
            // Record this message to prevent duplicates
            lastProcessedMessage = {
              id: messageId,
              timestamp: now
            };
            
            // Show notification immediately
            await self.registration.showNotification(notificationTitle, notificationOptions);
            console.log('[firebase-messaging-sw.js] *** PUSH NOTIFICATION SHOWN (Desktop) ***', {
              title: notificationTitle,
              tag: notificationOptions.tag,
              timestamp: Date.now()
            });
          }
        } else {
          console.log('[firebase-messaging-sw.js] Push event with no data');
          
          // [2025-06-22] Show a test notification even without data to prevent stuck state
          await self.registration.showNotification('Test Push Event', {
            body: 'Push event received but no data provided',
            icon: '/favicon.ico',
            tag: 'test-push-' + Date.now(),
            silent: true
          });
        }
      } catch (error) {
        console.error('[firebase-messaging-sw.js] Error in push event handler:', error);
        
        // [2025-06-22] Show error notification to prevent stuck state
        await self.registration.showNotification('Push Error', {
          body: 'Error processing push notification',
          icon: '/favicon.ico',
          tag: 'push-error-' + Date.now(),
          silent: true
        });
      }
    })()
  );
});

// [2025-06-22] Add periodic cleanup of old processed messages to prevent memory leaks
setInterval(() => {
  if (lastProcessedMessage && (Date.now() - lastProcessedMessage.timestamp) > 30000) {
    console.log('[firebase-messaging-sw.js] Cleaning up old processed message');
    lastProcessedMessage = null;
  }
}, 30000);

// [2025-06-21] Both onBackgroundMessage and push handlers work together
// onBackgroundMessage handles Firebase-initiated messages (iOS Safari)
// push handler provides fallback for Chrome desktop compatibility 