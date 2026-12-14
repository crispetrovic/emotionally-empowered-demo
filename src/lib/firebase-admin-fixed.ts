import * as admin from 'firebase-admin';
import { ServiceAccount } from 'firebase-admin/app';
import logger from '@/utils/logger';

// Ensure Firebase Admin is only initialized once
let firebaseApp: admin.app.App | undefined;

/**
 * Get a properly initialized Firebase Admin instance
 * This function handles private key encoding issues and ensures proper initialization
 */
function getFirebaseAdmin() {
  if (admin.apps.length > 0) {
    logger.debug('[FIREBASE-ADMIN] Using existing Firebase Admin instance');
    return {
      auth: admin.auth(),
      db: admin.firestore()
    };
  }

  try {
    // Check environment variables
    if (!process.env.FIREBASE_PRIVATE_KEY || 
        !process.env.FIREBASE_CLIENT_EMAIL || 
        !process.env.FIREBASE_PROJECT_ID) {
      throw new Error('Firebase Admin environment variables are missing');
    }
    
    logger.debug('[FIREBASE-ADMIN] Initializing', { projectId: process.env.FIREBASE_PROJECT_ID });
    
    // Fix private key encoding issues
    let privateKey = process.env.FIREBASE_PRIVATE_KEY;
    
    // 1. Remove enclosing quotes if present (from JSON stringification)
    if (privateKey.startsWith('"') && privateKey.endsWith('"')) {
      try {
        privateKey = JSON.parse(privateKey);
      } catch (e) {
        logger.error('[FIREBASE-ADMIN] Failed to parse private key JSON:', e instanceof Error ? e : new Error(String(e)));
        // Continue with the raw key if parsing fails
      }
    }
    
    // 2. Replace escaped newlines with actual newlines
    if (privateKey.includes('\\n')) {
      privateKey = privateKey.replace(/\\n/g, '\n');
    }
    
    // Debug the private key format (safely)
    logger.debug('[FIREBASE-ADMIN] Private key format check', {
      startsWith: privateKey.substring(0, 25),
      endsWith: privateKey.substring(privateKey.length - 25),
      containsNewlines: privateKey.includes('\n'),
      lineCount: privateKey.split('\n').length
    });
    
    const serviceAccount: ServiceAccount = {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: privateKey
    };
    
    // Initialize the app
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    
    logger.debug('[FIREBASE-ADMIN] Firebase Admin initialized successfully');
    
    return {
      auth: admin.auth(),
      db: admin.firestore()
    };
  } catch (error) {
    // Log detailed error information
    logger.error('[FIREBASE-ADMIN] Initialization failed:', error instanceof Error ? error : new Error(String(error)));
    
    // Rethrow to ensure the error is properly handled
    throw error;
  }
}

// Create export object with all required methods
const firebaseAdmin = {
  get auth() {
    return getFirebaseAdmin().auth;
  },
  get db() {
    return getFirebaseAdmin().db;
  },
  
  // Utility methods
  async verifyIdToken(token: string) {
    return getFirebaseAdmin().auth.verifyIdToken(token);
  },
  
  async createSessionCookie(idToken: string, expiresIn: number) {
    return getFirebaseAdmin().auth.createSessionCookie(idToken, { expiresIn });
  },
  
  async verifySessionCookie(sessionCookie: string) {
    return getFirebaseAdmin().auth.verifySessionCookie(sessionCookie, true);
  },
  
  async verifyAuthToken(token?: string) {
    if (!token) {
      throw new Error('No authorization token provided');
    }
    try {
      return await getFirebaseAdmin().auth.verifyIdToken(token);
    } catch (error: any) {
      if (error.code === 'auth/id-token-expired') {
        throw new Error('Authorization token expired');
      }
      throw new Error('Invalid authorization token');
    }
  }
};

export default firebaseAdmin; 