import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function GET(request: NextRequest) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    
    console.log('[AuthCheck] Request received');
    console.log('[AuthCheck] Auth header present:', !!authHeader);
    
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    console.log('[AuthCheck] Token length:', token.length);
    
    try {
      // Attempt to verify the token
      console.log('[AuthCheck] Verifying token...');
      const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
      
      // Return success with safe user info (no sensitive data)
      return NextResponse.json({
        authenticated: true,
        user: {
          uid: decodedToken.uid,
          email: decodedToken.email,
          emailVerified: decodedToken.email_verified,
          provider: decodedToken.firebase?.sign_in_provider,
          timestamp: new Date().toISOString()
        }
      });
    } catch (verifyError: any) {
      console.error('[AuthCheck] Token verification failed:', verifyError);
      
      return NextResponse.json({
        authenticated: false,
        error: verifyError.code || 'token_invalid',
        message: verifyError.message,
        timestamp: new Date().toISOString()
      }, { status: 401 });
    }
  } catch (error: any) {
    console.error('[AuthCheck] Unexpected error:', error);
    
    return NextResponse.json({
      authenticated: false,
      error: 'server_error',
      message: error.message || 'An unexpected error occurred',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
} 