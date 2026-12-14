/**
 * [2025-05-18] Debug route to verify environment-specific Firebase configurations
 * 
 * This is a temporary route for debugging and should be removed before production
 * It only shows non-sensitive information about the Firebase configuration
 */

import { NextResponse } from 'next/server';
import { getFirebaseConfig, logFirebaseConfiguration } from '@/utils/firebase-helpers';

export async function GET() {
  // Get the current environment
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  
  // Get the Firebase configuration
  const config = getFirebaseConfig();
  
  // Log the configuration (for server logs)
  logFirebaseConfiguration();
  
  // Only expose non-sensitive information
  const safeConfig = {
    environment: env,
    projectId: config.projectId,
    hasApiKey: !!config.apiKey,
    hasAuthDomain: !!config.authDomain,
    hasStorageBucket: !!config.storageBucket,
    hasMessagingSenderId: !!config.messagingSenderId,
    hasAppId: !!config.appId,
    hasVapidKey: !!config.vapidKey,
    vapidKeyLength: config.vapidKey?.length || 0,
    // Temporarily expose VAPID key for client access until env var issue is fixed
    vapidKey: config.vapidKey
  };
  
  return NextResponse.json({
    message: 'Firebase configuration debug',
    config: safeConfig,
    timestamp: new Date().toISOString()
  });
} 