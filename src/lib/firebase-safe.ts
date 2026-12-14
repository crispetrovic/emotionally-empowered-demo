/**
 * [2025-05-04] firebase-safe.ts
 * 
 * This module provides a safe way to initialize Firebase modules with proper error handling
 * to prevent server-side rendering failures and client/server mismatches.
 */

import logger from '@/utils/logger';

// Mock objects for when Firebase is not available
const mockAuth = {
  onAuthStateChanged: () => () => {},
  signInWithPopup: async () => ({ user: null }),
  signOut: async () => {},
  createUserWithEmailAndPassword: async () => ({ user: null }),
  signInWithEmailAndPassword: async () => ({ user: null }),
  signInWithRedirect: async () => ({ user: null }),
};

const mockFirestore = {
  collection: () => ({
    doc: () => ({
      get: async () => ({ exists: false, data: () => ({}) }),
      set: async () => {},
      update: async () => {},
    }),
    where: () => ({ get: async () => ({ docs: [] }) }),
  }),
};

/**
 * Safely loads Firebase modules with error handling
 */
async function getSafeFirebase() {
  // Log that we're trying to initialize Firebase
  logger.debug('[2025-05-04][FIREBASE-SAFE] Attempting to initialize Firebase');
  
  try {
    // Check if we're on the server and not browser
    const isServer = typeof window === 'undefined';
    logger.debug(`[2025-05-04][FIREBASE-SAFE] Execution environment: ${isServer ? 'server' : 'client'}`);

    // Only try to load Firebase in browser environment
    if (!isServer) {
      try {
        // Using dynamic import to ensure module is only loaded when needed
        const firebaseApp = await import('firebase/app');
        const firebaseAuth = await import('firebase/auth');
        
        return { 
          available: true,
          isServer: false,
          firebase: firebaseApp,
          auth: firebaseAuth,
        };
      } catch (importError) {
        logger.error('[2025-05-04][FIREBASE-SAFE] Failed to dynamically import Firebase:', importError instanceof Error ? importError : new Error(String(importError)));
        throw importError;
      }
    } else {
      logger.debug('[2025-05-04][FIREBASE-SAFE] Server-side environment detected, using mock Firebase');
      return {
        available: false,
        isServer: true,
        firebase: { initializeApp: () => {} },
        auth: mockAuth,
        firestore: mockFirestore,
      };
    }
  } catch (error) {
    logger.error('[2025-05-04][FIREBASE-SAFE] Error initializing Firebase:', error instanceof Error ? error : new Error(String(error)));
    return {
      available: false,
      isServer: typeof window === 'undefined',
      error,
      firebase: { initializeApp: () => {} },
      auth: mockAuth,
      firestore: mockFirestore,
    };
  }
}

export default getSafeFirebase; 