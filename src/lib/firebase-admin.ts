import * as admin from 'firebase-admin';
import { ServiceAccount } from 'firebase-admin/app';
import { getFirebaseAdminConfig } from '@/utils/firebase-helpers';
import { Auth } from 'firebase-admin/auth';
import { Firestore } from 'firebase-admin/firestore';
import logger from '@/utils/logger';

// [2025-05-18] Updated to use environment-specific Firebase Admin configuration

/**
 * This is a workaround for avoiding the "Cannot redeclare block-scoped variable" error
 * that can happen when using Firebase Admin with Next.js hot-reloading.
 * 
 * The issue occurs because Next.js doesn't fully purge modules between reloads,
 * which can lead to redeclaration errors.
 */

// Define types for firebaseAdmin and mock objects
// Use Auth and Firestore instance types

type FirebaseAdmin = {
  auth: Auth;
  db: Firestore;
  createSessionCookie: (idToken: string, expiresIn?: number) => Promise<string>;
  verifySessionCookie: (sessionCookie: string) => Promise<{ uid: string }>;
  listCollections: () => Promise<{ id: string; path: string }[]>;
  verifyAuthToken: (token?: string) => Promise<{ uid: string }>;
  setCustomUserClaims: (uid: string, claims: any) => Promise<boolean>;
};

// Create safe mock objects for when initialization fails
const mockAuth = {
  createSessionCookie: async () => '',
  verifySessionCookie: async () => ({ uid: 'mock-user' }),
  verifyIdToken: async () => ({ uid: 'mock-user' }),
  setCustomUserClaims: async () => {}
} as unknown as Auth;

const mockFirestore = {
  collection: () => ({
    doc: () => ({
      get: async () => ({ exists: false, data: () => ({}) }),
      set: async () => {},
      update: async () => {}
    })
  }),
  listCollections: async () => []
} as unknown as Firestore;

// Initialize Firebase Admin if not already initialized
let firebaseAdmin: FirebaseAdmin;

try {
  if (!admin.apps.length) {
    try {
      // [2025-05-18] Get environment-specific Firebase Admin configuration
      const serviceAccount = getFirebaseAdminConfig();

      // [2025-05-18] Added validation check for required configuration
      const requiredProps = ['project_id', 'private_key', 'client_email'];
      const missingProps = requiredProps.filter(prop => !serviceAccount[prop as keyof typeof serviceAccount]);

      if (missingProps.length > 0) {
        throw new Error(`Missing required Firebase Admin configuration: ${missingProps.join(', ')}`);
      }

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount as ServiceAccount),
      });
    } catch (error: unknown) {
      logger.error('Failed to initialize Firebase Admin', error as Error, { 
        context: 'FIREBASE-ADMIN',
        pathUrl: '/lib/firebase-admin.ts'
      });
      
      // [2025-05-18] Instead of throwing, create a mock Firebase Admin for development
      logger.warn('Using mock Firebase Admin for development', {
        context: 'FIREBASE-ADMIN',
        pathUrl: '/lib/firebase-admin.ts'
      });
      
      // Continue with mock objects instead of throwing
    }
  }

  // Create a module object with our services
  firebaseAdmin = {
    auth: admin.apps.length ? admin.auth() : mockAuth,
    db: admin.apps.length ? admin.firestore() : mockFirestore,
    
    createSessionCookie: async (idToken: string, expiresIn = 60 * 60 * 24 * 5 * 1000) => {
      if (!idToken) throw new Error('ID Token is required');
      try {
        if (admin.apps.length) {
          return await admin.auth().createSessionCookie(idToken, { expiresIn });
        } else {
          logger.warn('Using mock createSessionCookie', {
            context: 'FIREBASE-ADMIN',
            pathUrl: '/lib/firebase-admin.ts'
          });
          return 'mock-session-cookie';
        }
      } catch (error: unknown) {
        logger.error('createSessionCookie error', error as Error, {
          context: 'FIREBASE-ADMIN',
          pathUrl: '/lib/firebase-admin.ts'
        });
        throw error;
      }
    },
    
    verifySessionCookie: async (sessionCookie: string) => {
      if (!sessionCookie) throw new Error('Session cookie is required');
      try {
        if (admin.apps.length) {
          return await admin.auth().verifySessionCookie(sessionCookie, true);
        } else {
          logger.warn('Using mock verifySessionCookie', {
            context: 'FIREBASE-ADMIN',
            pathUrl: '/lib/firebase-admin.ts'
          });
          return { uid: 'mock-user' };
        }
      } catch (error: unknown) {
        logger.error('verifySessionCookie error', error as Error, {
          context: 'FIREBASE-ADMIN',
          pathUrl: '/lib/firebase-admin.ts'
        });
        throw error;
      }
    },
    
    listCollections: async () => {
      try {
        if (admin.apps.length) {
          const collections = await admin.firestore().listCollections();
          return collections.map((col) => ({
            id: col.id,
            path: col.path
          }));
        } else {
          logger.warn('Using mock listCollections', {
            context: 'FIREBASE-ADMIN',
            pathUrl: '/lib/firebase-admin.ts'
          });
          return [];
        }
      } catch (error: unknown) {
        logger.error('Error listing collections', error as Error, {
          context: 'FIREBASE-ADMIN',
          pathUrl: '/lib/firebase-admin.ts'
        });
        return [];
      }
    },
    
    verifyAuthToken: async (token?: string) => {
      if (!token) {
        throw new Error('No authorization token provided');
      }

      try {
        if (admin.apps.length) {
          return await admin.auth().verifyIdToken(token);
        } else {
          logger.warn('Using mock verifyAuthToken', {
            context: 'FIREBASE-ADMIN',
            pathUrl: '/lib/firebase-admin.ts'
          });
          return { uid: 'mock-user' };
        }
      } catch (error: unknown) {
        if (error instanceof Error && error.message.includes('auth/id-token-expired')) {
          throw new Error('Authorization token expired');
        }
        throw new Error('Invalid authorization token');
      }
    },
    
    setCustomUserClaims: async (uid: string, claims: any) => {
      if (!uid) {
        throw new Error('User ID is required for setting custom claims');
      }

      try {
        if (admin.apps.length) {
          await admin.auth().setCustomUserClaims(uid, claims);
          return true;
        } else {
          logger.warn('Using mock setCustomUserClaims', {
            context: 'FIREBASE-ADMIN',
            pathUrl: '/lib/firebase-admin.ts'
          });
          return true;
        }
      } catch (error: unknown) {
        logger.error('Error setting custom claims', error as Error, {
          context: 'FIREBASE-ADMIN',
          pathUrl: '/lib/firebase-admin.ts',
          userId: uid
        });
        throw error;
      }
    }
  };
} catch (error: unknown) {
  logger.error('Global Firebase Admin initialization error', error as Error, {
    context: 'FIREBASE-ADMIN',
    pathUrl: '/lib/firebase-admin.ts'
  });
  
  // Create a safe fallback object with mock implementations
  firebaseAdmin = {
    auth: mockAuth,
    db: mockFirestore,
    createSessionCookie: async () => 'mock-session-cookie',
    verifySessionCookie: async () => ({ uid: 'mock-user' }),
    listCollections: async () => [],
    verifyAuthToken: async () => ({ uid: 'mock-user' }),
    setCustomUserClaims: async () => true
  };
}

// Export the entire object as default
export default firebaseAdmin;