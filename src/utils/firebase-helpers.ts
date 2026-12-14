/**
 * [2025-05-18] Firebase helper utilities
 * Provides functions for working with Firebase configuration in different environments
 * Follows the same pattern as stripe-helpers.ts
 */

/**
 * Gets the appropriate Firebase configuration based on the current environment
 * 
 * Uses environment variables:
 * - NEXT_PUBLIC_APP_ENV: 'local', 'dev', or 'production'
 * 
 * @returns The environment-appropriate Firebase configuration
 */
export function getFirebaseConfig() {
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  
  // Base configuration - common to all environments
  const baseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY
  };
  
  return baseConfig;
}

/**
 * Gets the appropriate Firebase Admin configuration based on the current environment
 * 
 * Uses environment variables:
 * - NEXT_PUBLIC_APP_ENV: 'local', 'dev', or 'production'
 * - FIREBASE_PROJECT_ID: The Firebase project ID
 * - FIREBASE_CLIENT_EMAIL: The Firebase client email
 * - FIREBASE_PRIVATE_KEY: The Firebase private key
 * 
 * @returns The environment-appropriate Firebase Admin configuration
 */
export function getFirebaseAdminConfig() {
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  
  console.log(`[2025-05-18][FIREBASE-ADMIN] Using ${env} environment configuration`);
  
  return {
    type: 'service_account',
    project_id: process.env.FIREBASE_PROJECT_ID,
    private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    client_email: process.env.FIREBASE_CLIENT_EMAIL,
    auth_uri: 'https://accounts.google.com/o/oauth2/auth',
    token_uri: 'https://oauth2.googleapis.com/token',
    auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
    client_x509_cert_url: process.env.FIREBASE_CERT_URL
  };
}

/**
 * Logs diagnostic information about the Firebase configuration
 * Useful for debugging environment-specific issues
 */
export function logFirebaseConfiguration(): void {
  if (typeof window !== 'undefined') return; // Only run on server side
  
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  const config = getFirebaseConfig();
  
  // console.log('[2025-05-18][FIREBASE] Environment configuration:', {
  //   environment: env,
  //   projectId: config.projectId,
  //   hasApiKey: !!config.apiKey,
  //   hasAuthDomain: !!config.authDomain,
  //   hasStorageBucket: !!config.storageBucket,
  //   hasMessagingSenderId: !!config.messagingSenderId,
  //   hasAppId: !!config.appId,
  //   hasVapidKey: !!config.vapidKey
  // });
} 