/**
 * Session Verification API Endpoint
 * Updated: May 16, 2025
 * 
 * This endpoint verifies the session cookie and returns the associated Firebase custom token.
 * Used for seamless authentication across all device types.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import firebaseAdmin from '@/lib/firebase-admin';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  console.log('[AUTH] Session verification started');
  
  // Get base URL for logging
  const protocol = request.headers.get('x-forwarded-proto') || 'http';
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const baseUrl = `${protocol}://${host}`;
  
  // Get device info for diagnostics
  const userAgent = request.headers.get('user-agent') || 'unknown';
  const isIOS = /iPad|iPhone|iPod/.test(userAgent);
  const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent);
  const isMobile = /iPhone|iPad|iPod|Android|Mobile/.test(userAgent);
  const referer = request.headers.get('referer') || 'unknown';
  const isAuthFlow = request.headers.get('x-auth-flow') === 'true';
  
  if (isAuthFlow) {
    console.log('[AUTH] Request identified as part of authentication flow');
  }
  
  try {
    // Get the session ID from cookies
    const cookieStore = await cookies();
    const cookiesList = cookieStore.getAll();
    
    // Enhanced logging for ngrok domains
    const hostname = request.headers.get('host') || '';
    const isNgrok = hostname.includes('ngrok');
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    console.log('[AUTH] Cookies found:', cookiesList.length, 'Is ngrok:', isNgrok);
    
    const sessionId = cookieStore.get('auth_session')?.value;
    
    if (!sessionId) {
      console.log('[AUTH] No session cookie found');
      if (isNgrok) {
        console.log('[AUTH] Request is from ngrok domain:', hostname);
      }
      
      return NextResponse.json({ 
        error: 'No session cookie', 
        success: false 
      }, { status: 401 });
    }
    
    console.log(`[AUTH] Found session cookie: ${sessionId.substring(0, 8)}...`);
    
    try {
      // Get the session from Firestore
      const db = getFirestore();
      const sessionDoc = await db.collection('auth_sessions').doc(sessionId).get();
      
      if (!sessionDoc.exists) {
        console.log(`[AUTH] Session not found: ${sessionId.substring(0, 8)}...`);
        
        // Clear invalid session cookie
        const response = NextResponse.json({ 
          error: 'Invalid session', 
          success: false 
        }, { status: 401 });
        
        response.cookies.set({
          name: 'auth_session',
          value: '',
          expires: new Date(0),
          path: '/'
        });
        
        return response;
      }
      
      const session = sessionDoc.data() as {
        userId: string;
        created: string;
        expires: string;
        deviceInfo?: { isIOS: boolean; isSafari: boolean; isMobile: boolean };
        email?: string;
      };
      
      console.log(`[AUTH] Session retrieved for user: ${session.userId}`);
      
      // Check if session is expired
      if (new Date(session.expires) < new Date()) {
        console.log(`[AUTH] Session expired for user: ${session.userId}`);
        
        // Clear the expired cookie
        const response = NextResponse.json({ 
          error: 'Session expired', 
          success: false 
        }, { status: 401 });
        
        response.cookies.set({
          name: 'auth_session',
          value: '',
          expires: new Date(0),
          path: '/'
        });
        
        return response;
      }
      
      // Validate the session and generate a new custom token
      try {
        // [2024-06-XX] Fix: Generate a new custom token on demand for each session validation.
        // Reference: See project_config.md (Authentication & Session Management)
        // This ensures the frontend always receives a fresh, valid custom token.
        let customToken;
        try {
          customToken = await firebaseAdmin.auth.createCustomToken(session.userId);
        } catch (customTokenError) {
          console.error('[AUTH] Failed to create custom token:', customTokenError);
          // Clear invalid session cookie
          const response = NextResponse.json({ 
            error: 'Failed to create custom token', 
            success: false 
          }, { status: 500 });
          response.cookies.set({
            name: 'auth_session',
            value: '',
            expires: new Date(0),
            path: '/'
          });
          return response;
        }
        // Extend session expiration time
        await db.collection('auth_sessions').doc(sessionId).update({
          expires: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString() // 5 days
        });
        
        // Conditionally set secure flag based on environment and ngrok
        // In development with ngrok, don't use secure to avoid SSL issues
        const useSecureFlag = !(isDevelopment && isNgrok);
        
        // Update cookie to match the new expiration
        const response = NextResponse.json({ 
          token: customToken,
          userId: session.userId,
          expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
          success: true 
        });
        
        response.cookies.set({
          name: 'auth_session',
          value: sessionId,
          maxAge: 5 * 24 * 60 * 60, // 5 days in seconds
          path: '/',
          httpOnly: true,
          secure: useSecureFlag,
          sameSite: 'lax'
        });
        
        console.log(`[AUTH] Valid session for user: ${session.userId}`);
        console.log(`[AUTH] Cookie secure flag: ${useSecureFlag ? 'enabled' : 'disabled for ngrok development'}`);
        
        return response;
      } catch (tokenError) {
        console.error('[AUTH] Token validation error:', tokenError);
        // Clear invalid session cookie
        const response = NextResponse.json({ 
          error: 'Invalid token in session', 
          success: false 
        }, { status: 401 });
        response.cookies.set({
          name: 'auth_session',
          value: '',
          expires: new Date(0),
          path: '/'
        });
        return response;
      }
    } catch (firestoreError) {
      console.error('[AUTH] Firestore error:', firestoreError);
      
      return NextResponse.json({ 
        error: 'Session verification failed', 
        success: false 
      }, { status: 500 });
    }
  } catch (error) {
    console.error('[AUTH] Unexpected error:', error);
    
    return NextResponse.json({ 
      error: 'Session verification failed', 
      success: false 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  /**
   * Handles session creation for email/password sign-in.
   * Expects a JSON body: { idToken: string }
   * Verifies the token, creates/updates Firestore session, sets auth_session cookie.
   * Returns: { success: boolean, userId?: string, error?: string }
   *
   * 2024-06-10: Added by AI to enable persistent sessions for email/password users.
   * 2024-06-XX: Updated to store only session metadata, not a custom token. See project_config.md.
   */
  try {
    const body = await request.json();
    const idToken = body.idToken;
    if (!idToken) {
      return NextResponse.json({ success: false, error: 'Missing idToken' }, { status: 400 });
    }

    // Verify the Firebase ID token
    let decodedToken;
    try {
      decodedToken = await firebaseAdmin.auth.verifyIdToken(idToken);
    } catch (err) {
      console.error('[AUTH] Invalid ID token:', err);
      return NextResponse.json({ success: false, error: 'Invalid ID token' }, { status: 401 });
    }

    const userId = decodedToken.uid;
    const userEmail = decodedToken.email || '';
    const now = new Date();
    const expires = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000); // 5 days
    const sessionId = `${userId}-${now.getTime()}`;

    // Store only session metadata in Firestore
    const db = getFirestore();
    await db.collection('auth_sessions').doc(sessionId).set({
      userId,
      created: now.toISOString(),
      expires: expires.toISOString(),
      deviceInfo: {},
      email: userEmail
    });

    // Set the session cookie
    const hostname = request.headers.get('host') || '';
    const isNgrok = hostname.includes('ngrok');
    const isDevelopment = process.env.NODE_ENV === 'development';
    const useSecureFlag = !(isDevelopment && isNgrok);

    const response = NextResponse.json({ success: true, userId });
    response.cookies.set({
      name: 'auth_session',
      value: sessionId,
      maxAge: 5 * 24 * 60 * 60, // 5 days in seconds
      path: '/',
      httpOnly: true,
      secure: useSecureFlag,
      sameSite: 'lax'
    });
    return response;
  } catch (error) {
    console.error('[AUTH] Session creation error:', error);
    return NextResponse.json({ success: false, error: 'Session creation failed' }, { status: 500 });
  }
} 