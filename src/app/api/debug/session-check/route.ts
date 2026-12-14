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
    // Check session cookie
    const sessionCookie = request.cookies.get('__session');
    
    console.log('[SessionCheck] Request received');
    console.log('[SessionCheck] Session cookie present:', !!sessionCookie);
    
    // Check authorization header
    const authHeader = request.headers.get('authorization');
    console.log('[SessionCheck] Auth header present:', !!authHeader);
    
    const result: any = {
      sessionCookie: {
        present: !!sessionCookie,
        length: sessionCookie?.value?.length || 0
      },
      authHeader: {
        present: !!authHeader,
        isBearer: authHeader?.startsWith('Bearer ') || false
      },
      cookies: {}
    };
    
    // Log all cookies for debugging
    request.cookies.getAll().forEach(cookie => {
      result.cookies[cookie.name] = {
        value: cookie.name === '__session' ? 
          (cookie.value.substring(0, 10) + '...' + cookie.value.substring(cookie.value.length - 10)) :
          cookie.value
      };
    });
    
    // If session cookie exists, try to verify it
    if (sessionCookie?.value) {
      try {
        console.log('[SessionCheck] Verifying session cookie...');
        const decodedSession = await firebaseAdmin.auth.verifySessionCookie(sessionCookie.value);
        
        result.sessionVerification = {
          success: true,
          uid: decodedSession.uid,
          email: decodedSession.email
        };
        
        console.log('[SessionCheck] Session cookie verification successful:', {
          uid: decodedSession.uid
        });
      } catch (sessionError: any) {
        console.error('[SessionCheck] Session verification error:', sessionError);
        
        result.sessionVerification = {
          success: false,
          error: sessionError.message,
          code: sessionError.code
        };
      }
    }
    
    // If auth header exists, try to verify the token
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split('Bearer ')[1];
      
      try {
        console.log('[SessionCheck] Verifying auth token...');
        
        // Try both verification methods
        try {
          const decodedDirectToken = await firebaseAdmin.auth.verifyIdToken(token);
          result.authTokenVerification = {
            directMethod: {
              success: true,
              uid: decodedDirectToken.uid,
              email: decodedDirectToken.email
            }
          };
        } catch (directError: any) {
          result.authTokenVerification = {
            directMethod: {
              success: false,
              error: directError.message,
              code: directError.code
            }
          };
        }
        
        try {
          const decodedWrapperToken = await firebaseAdmin.auth.verifyIdToken(token);
          result.authTokenVerification = {
            ...result.authTokenVerification,
            wrapperMethod: {
              success: true,
              uid: decodedWrapperToken.uid,
              email: decodedWrapperToken.email
            }
          };
        } catch (wrapperError: any) {
          result.authTokenVerification = {
            ...result.authTokenVerification,
            wrapperMethod: {
              success: false,
              error: wrapperError.message
            }
          };
        }
      } catch (tokenError: any) {
        console.error('[SessionCheck] Token verification error:', tokenError);
      }
    }
    
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[SessionCheck] Unexpected error:', error);
    
    return NextResponse.json({
      error: 'Unexpected error',
      message: error.message,
      stack: error.stack
    }, { status: 500 });
  }
} 