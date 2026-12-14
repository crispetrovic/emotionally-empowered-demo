'use client';

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore, Firestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getMessaging, Messaging, isSupported } from 'firebase/messaging';
import { getFirebaseConfig, logFirebaseConfiguration } from '@/utils/firebase-helpers';

// [2025-05-18] Updated to use environment-specific Firebase configuration
console.log('[2025-05-18][FIREBASE] Starting Firebase client initialization');

// Initialize Firebase variables
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let messaging: Messaging | null = null;

// [2025-05-18] Get environment-specific Firebase configuration
const firebaseConfig = getFirebaseConfig();

// Debug: Log environment variables
console.log('Firebase Environment Variables:', {
  apiKey: firebaseConfig.apiKey ? '[SET]' : '[NOT SET]',
  authDomain: firebaseConfig.authDomain ? '[SET]' : '[NOT SET]',
  projectId: firebaseConfig.projectId ? '[SET]' : '[NOT SET]',
  storageBucket: firebaseConfig.storageBucket ? '[SET]' : '[NOT SET]',
  messagingSenderId: firebaseConfig.messagingSenderId ? '[SET]' : '[NOT SET]',
  appId: firebaseConfig.appId ? '[SET]' : '[NOT SET]'
});

// [2025-05-04] Safer Firebase initialization with server detection
const initializeFirebase = async () => {
  try {
    // Check if we're on the server
    const isServer = typeof window === 'undefined';
    console.log(`[2025-05-18][FIREBASE] Initializing Firebase in ${isServer ? 'server' : 'client'} environment`);
    
    if (isServer) {
      console.warn('[2025-05-18][FIREBASE] Server-side initialization detected - using mock objects');
      
      // Return mock objects for server-side rendering
      return {
        app: {} as FirebaseApp,
        auth: {} as Auth,
        db: {} as Firestore,
        messaging: null
      };
    }

    // Check for existing Firebase instance
    if (!getApps().length) {
      app = initializeApp(firebaseConfig);
      console.log('[2025-05-18][FIREBASE] Firebase initialized successfully');
    } else {
      app = getApps()[0];
      console.log('[2025-05-18][FIREBASE] Using existing Firebase instance');
    }

    auth = getAuth(app);
    
    // IMPORTANT: Set Firebase auth persistence to LOCAL
    // [2025-06-28] Changed from SESSION to LOCAL to fix iOS Safari authentication loop
    // This keeps users logged in across app switches while enhanced logout handles cleanup
    // LOCAL persists across browser sessions, SESSION would clear on app switch (causing iOS loop)
    setPersistence(auth, browserLocalPersistence)
      .then(() => {
        console.log('[2025-06-28][FIREBASE] Auth persistence set to browserLocalPersistence');
      })
      .catch((error) => {
        console.error('[2025-06-28][FIREBASE] Error setting auth persistence:', error);
      });
    
    db = getFirestore(app);

    // Initialize messaging synchronously if supported
    try {
      const supported = await isSupported();
      if (supported) {
        messaging = getMessaging(app);
        console.log('[2025-05-18][FIREBASE] Messaging initialized successfully');
      } else {
        console.warn('[2025-05-18][FIREBASE] Messaging not supported in this browser');
        messaging = null;
      }
    } catch (error) {
      console.error('[2025-05-18][FIREBASE] Error checking messaging support:', error);
      messaging = null;
    }

    // Only enable persistence in production and in browser environment
    if (process.env.NODE_ENV !== 'development' && typeof window !== 'undefined') {
      enableIndexedDbPersistence(db).catch((err) => {
        if (err.code === 'failed-precondition') {
          console.warn('Multiple tabs open, persistence can only be enabled in one tab at a time.');
        } else if (err.code === 'unimplemented') {
          console.warn('The current browser doesn\'t support persistence.');
        } else {
          console.error('Error enabling persistence:', err);
        }
      });
    } else {
      console.log('[2025-05-18][FIREBASE] Development mode: Disabling persistence');
    }

    return { app, auth, db, messaging };
  } catch (error) {
    console.error('[2025-05-18][FIREBASE] Error initializing Firebase:', error);
    
    // Return safe fallback for error case
    return {
      app: {} as FirebaseApp,
      auth: {} as Auth,
      db: {} as Firestore,
      messaging: null
    };
  }
};

// Initialize Firebase - but since we made it async, we need to handle this differently
// For now, initialize synchronously for non-messaging parts
const isServer = typeof window === 'undefined';

if (!isServer) {
  // Check for existing Firebase instance
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
    console.log('[2025-05-18][FIREBASE] Firebase initialized successfully');
  } else {
    app = getApps()[0];
    console.log('[2025-05-18][FIREBASE] Using existing Firebase instance');
  }

  auth = getAuth(app);
  
  // IMPORTANT: Set Firebase auth persistence to LOCAL
  // [2025-06-28] Changed from SESSION to LOCAL to fix iOS Safari authentication loop
  setPersistence(auth, browserLocalPersistence)
    .then(() => {
      console.log('[2025-06-28][FIREBASE] Auth persistence set to browserLocalPersistence');
    })
    .catch((error) => {
      console.error('[2025-06-28][FIREBASE] Error setting auth persistence:', error);
    });
  
  db = getFirestore(app);

  // Initialize messaging properly
  isSupported().then((supported) => {
    if (supported) {
      messaging = getMessaging(app);
      console.log('[2025-05-18][FIREBASE] Messaging initialized successfully');
    } else {
      console.warn('[2025-05-18][FIREBASE] Messaging not supported in this browser');
    }
  }).catch((error) => {
    console.error('[2025-05-18][FIREBASE] Error checking messaging support:', error);
  });

  // Only enable persistence in production and in browser environment
  if (process.env.NODE_ENV !== 'development') {
    enableIndexedDbPersistence(db).catch((err) => {
      if (err.code === 'failed-precondition') {
        console.warn('Multiple tabs open, persistence can only be enabled in one tab at a time.');
      } else if (err.code === 'unimplemented') {
        console.warn('The current browser doesn\'t support persistence.');
      } else {
        console.error('Error enabling persistence:', err);
      }
    });
  } else {
    console.log('[2025-05-18][FIREBASE] Development mode: Disabling persistence');
  }
} else {
  // Server-side fallbacks
  app = {} as FirebaseApp;
  auth = {} as Auth;
  db = {} as Firestore;
  messaging = null;
}

// [2025-05-18] Testing auth object availability
console.log('[2025-05-18][FIREBASE] Auth object check:', {
  defined: !!auth,
  hasSignOut: auth && typeof auth.signOut === 'function',
  hasOnAuthStateChanged: auth && typeof auth.onAuthStateChanged === 'function'
});

// Export a function to get messaging when it's ready
export const getMessagingInstance = async (): Promise<Messaging | null> => {
  if (typeof window === 'undefined') return null;
  
  // If messaging is already initialized, return it
  if (messaging) return messaging;
  
  // Wait for messaging to be supported and initialize
  try {
    const supported = await isSupported();
    if (supported && app) {
      messaging = getMessaging(app);
      console.log('[2025-05-18][FIREBASE] Messaging initialized on demand');
      return messaging;
    }
  } catch (error) {
    console.error('[2025-05-18][FIREBASE] Error initializing messaging on demand:', error);
  }
  
  return null;
};

export { auth, db, app, messaging }; 