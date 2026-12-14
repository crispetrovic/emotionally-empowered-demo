export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { addCorsHeaders, handleCorsPreflightRequest } from '@/app/api/cors';

// Add OPTIONS method for CORS preflight requests
export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflightRequest(request);
}

// Common verification logic
async function verifyAuthToken(request: NextRequest) {
  console.log('[Verify API] Starting token verification');
  
  // Check if this is part of the authentication flow
  const isAuthFlow = request.headers.get('x-auth-flow') === 'true';
  if (isAuthFlow) {
    console.log('[Verify API] Request identified as part of authentication flow');
  }
  
  // Check required environment variables
  if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) {
    console.error('[Verify API] Missing required Firebase credentials');
    return NextResponse.json(
      { error: 'Server configuration error: Missing Firebase credentials' },
      { status: 500 }
    );
  }

  try {
    // Check if we have an auth token in the header
    const authHeader = request.headers.get('authorization');
    console.log('[Verify API] Authorization header present:', !!authHeader);
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('[Verify API] No valid authorization header found');
      
      const response = NextResponse.json(
        { isAuthenticated: false, error: 'No authentication token provided' },
        { status: 401 }
      );
      
      return await addCorsHeaders(request, response);
    }
    
    // Extract the token
    const token = authHeader.split(' ')[1];
    
    // Verify the token with Firebase Admin
    try {
      console.log('[Verify API] Attempting to verify token with Firebase Admin');
      const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
      console.log('[Verify API] Token verified successfully, user:', decodedToken.uid);
      
      const response = NextResponse.json({ 
        isAuthenticated: true,
        user: {
          uid: decodedToken.uid,
          email: decodedToken.email || '',
          emailVerified: decodedToken.email_verified || false
        }
      });
      
      return await addCorsHeaders(request, response);
    } catch (tokenError: any) {
      console.error('[Verify API] Token verification failed:', tokenError?.message);
      
      const response = NextResponse.json(
        { 
          isAuthenticated: false, 
          error: 'Token verification failed',
          details: {
            message: tokenError?.message,
            code: tokenError?.code
          }
        },
        { status: 401 }
      );
      
      return await addCorsHeaders(request, response);
    }
  } catch (error: unknown) {
    // Enhanced error logging
    const err = error as { name?: string; message?: string; code?: string; stack?: string };
    console.error('[Verify API] Authentication verification failed:', {
      errorName: err.name,
      errorMessage: err.message,
      errorCode: err.code,
      errorStack: err.stack,
    });
    
    const response = NextResponse.json(
      { 
        isAuthenticated: false, 
        error: 'Authentication verification failed',
        details: {
          name: err.name,
          message: err.message,
          code: err.code
        }
      },
      { status: 401 }
    );
    
    return await addCorsHeaders(request, response);
  }
}

// Handle POST requests
export async function POST(request: NextRequest) {
  return verifyAuthToken(request);
}

// Handle GET requests
export async function GET(request: NextRequest) {
  console.log('[Verify API] Received GET request');
  return verifyAuthToken(request);
} 