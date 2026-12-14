import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import Stripe from 'stripe';
import { getStripeSecretKey } from '@/utils/stripe-helpers';

// Initialize Stripe with environment-specific secret key
const stripe = new Stripe(getStripeSecretKey(), {
  apiVersion: '2025-04-30.basil' as any,
});

// Add a console.log to verify what we're importing
console.log('[User Data API] Firebase admin imports:', { 
  authType: typeof firebaseAdmin.auth, 
  dbType: typeof firebaseAdmin.db 
});

async function verifyAndGetUserData(request: NextRequest) {
  // Get the authorization token from the request header
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    console.log('[User Data API] No token provided');
    throw new Error('No token provided');
  }

  const token = authHeader.split('Bearer ')[1];
  
  // Verify the token and get the user
  console.log('[User Data API] Verifying token...');
  
  // Check if auth and db are correctly imported
  if (!firebaseAdmin.auth || !firebaseAdmin.db) {
    console.error('[User Data API] Firebase admin services not properly imported');
    throw new Error('Firebase admin services not available');
  }
  
  const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
  const userId = decodedToken.uid;
  console.log('[User Data API] Token verified for user:', { userId, email: decodedToken.email });

  // Reference to the user's document
  console.log('[User Data API] Getting user document...');
  const userRef = firebaseAdmin.db.collection('users').doc(userId);
  
  // Get the current user document
  const userDoc = await userRef.get();
  console.log('[User Data API] User document exists:', userDoc.exists);
  
  if (!userDoc.exists) {
    // If the user document doesn't exist, initialize it with default values
    const defaultUserData = {
      userId,
      email: decodedToken.email,
      firstName: decodedToken.name?.split(' ')[0] || '',
      lastName: decodedToken.name?.split(' ').slice(1).join(' ') || '',
      displayName: decodedToken.name || '',
      createdAt: new Date().toISOString(),
      subscriptionStatus: 'free',
      entryCount: 0,
      lastLoginAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    console.log('[User Data API] Creating new user document with default data');
    await userRef.set(defaultUserData);
    
    return { userData: defaultUserData };
  }

  const userData = userDoc.data();
  if (!userData) {
    throw new Error('User data is undefined');
  }

  // Update lastLoginAt and updatedAt
  const updates: Record<string, any> = {
    lastLoginAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Update displayName if it's missing or different from firstName + lastName
  const currentDisplayName = `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
  if (!userData.displayName || userData.displayName !== currentDisplayName) {
    updates.displayName = currentDisplayName;
  }

  if (Object.keys(updates).length > 0) {
    await userRef.update(updates);
    console.log('[User Data API] Updated user document with latest timestamps');
  }

  console.log('[User Data API] Retrieved user data');
  return { userData: { ...userData, ...updates } };
}

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  console.log('[User Data API] GET Route called');
  
  try {
    const result = await verifyAndGetUserData(request);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[User Data API] Error details:', {
      name: error?.name,
      message: error?.message,
      code: error?.code,
      stack: error?.stack
    });
    
    // Return appropriate status code based on error type
    let status = 500;
    let message = 'Failed to fetch user data';
    
    if (error?.message === 'No token provided') {
      status = 401;
      message = 'No token provided';
    } else if (error?.code === 'auth/id-token-expired') {
      status = 401;
      message = 'Authentication expired';
    } else if (error?.code?.startsWith('auth/')) {
      status = 401;
      message = 'Authentication failed';
    }
    
    return NextResponse.json(
      { error: message },
      { status }
    );
  }
}

export async function POST(request: NextRequest) {
  console.log('[User Data API] POST Route called');
  
  try {
    const result = await verifyAndGetUserData(request);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[User Data API] Error details:', {
      name: error?.name,
      message: error?.message,
      code: error?.code,
      stack: error?.stack
    });
    
    // Return appropriate status code based on error type
    let status = 500;
    let message = 'Failed to fetch user data';
    
    if (error?.message === 'No token provided') {
      status = 401;
      message = 'No token provided';
    } else if (error?.code === 'auth/id-token-expired') {
      status = 401;
      message = 'Authentication expired';
    } else if (error?.code?.startsWith('auth/')) {
      status = 401;
      message = 'Authentication failed';
    }
    
    return NextResponse.json(
      { error: message },
      { status }
    );
  }
} 