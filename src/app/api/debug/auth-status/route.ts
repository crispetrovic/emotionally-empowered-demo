export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function GET(request: NextRequest) {
  // Require Firebase ID token in Authorization header
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
  }
  const token = authHeader.split(' ')[1];
  try {
    await firebaseAdmin.auth.verifyIdToken(token);
  } catch (authError) {
    return NextResponse.json({ error: 'Invalid authentication token' }, { status: 401 });
  }

  try {
    // Get the session cookie
    const sessionCookie = request.cookies.get('__session')?.value;
    const isLoggingOut = request.cookies.get('logging_out')?.value === 'true';
    const justLoggedOut = request.cookies.get('just_logged_out')?.value === 'true';
    
    // Get all cookies for debugging
    const allCookies = request.cookies.getAll().map(cookie => ({
      name: cookie.name,
      value: cookie.name === '__session' ? '***hidden***' : cookie.value
    }));
    
    let authStatus: { verified: boolean; uid: string | null; error: string | null; hasSessionCookie: boolean } = {
      verified: false,
      uid: null,
      error: null,
      hasSessionCookie: !!sessionCookie
    };
    
    // If there's a session cookie, try to verify it
    if (sessionCookie) {
      try {
        const decodedToken = await firebaseAdmin.auth.verifySessionCookie(sessionCookie);
        authStatus = {
          verified: true,
          uid: decodedToken.uid,
          error: null,
          hasSessionCookie: true
        };
      } catch (error: any) {
        authStatus = {
          verified: false,
          uid: null,
          error: error.message,
          hasSessionCookie: true
        };
      }
    }
    
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      authStatus,
      cookieFlags: {
        isLoggingOut,
        justLoggedOut
      },
      cookies: allCookies,
      requestHeaders: Object.fromEntries(request.headers.entries())
    });
  } catch (error: any) {
    return NextResponse.json({
      status: 'error',
      message: error.message,
      stack: error.stack
    }, {
      status: 500
    });
  }
} 