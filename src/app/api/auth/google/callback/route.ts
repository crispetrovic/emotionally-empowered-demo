/**
 * Google OAuth Callback API Route
 * Updated: May 16, 2025
 * 
 * This endpoint handles the OAuth callback from Google, creates or retrieves a Firebase user,
 * and implements a streamlined authentication flow that directly sets a session cookie and
 * redirects to the home page for all devices.
 */

import { NextRequest, NextResponse } from 'next/server';
// [2025-01-05] Removed backend auth diagnostics import
import firebaseAdmin from '@/lib/firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import crypto from 'crypto';

// Define the type for global session storage
declare global {
  var TOKEN_SESSIONS: Record<string, {
    token: string;
    created: number;
    expires: number;
    userId: string;
  }>;
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  // Reduced logging - only log start of callback
  console.log('[AUTH] Google callback started');

  try {
    // Dynamically determine the base URL from the request
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || 'localhost';
    const baseUrl = `${protocol}://${host}`;
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

    // Get client IP address for session tracking
    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      'unknown';
    
    // Parse the code from the query string
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    if (!code) {
      console.error('[AUTH] Missing code in callback');
      return NextResponse.json({ error: 'Missing code in callback' }, { status: 400 });
    }

    // Exchange code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_OAUTH_CLIENT_ID!,
        client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return NextResponse.json({ error: 'Failed to exchange code for tokens' }, { status: 400 });
    }

    // Get user info
    const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userInfo = await userInfoRes.json();
    console.log('[AUTH] User authenticated:', userInfo.email);

    // Parse firstName and lastName from userInfo.name
    const nameParts = userInfo.name.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    // Simplified user handling
    let firebaseUser = null;
    let userUid = userInfo.sub;
    let foundByEmail = false;

    // Try to get user by Google sub (UID)
    try {
      firebaseUser = await firebaseAdmin.auth.getUser(userInfo.sub);
      userUid = userInfo.sub;
      console.log('[AUTH] Found user by Google ID:', userUid);
    } catch (err) {
      const error = err as any;
      if (error.code === 'auth/user-not-found') {
        // Try to get user by email
        try {
          firebaseUser = await firebaseAdmin.auth.getUserByEmail(userInfo.email);
          userUid = firebaseUser.uid;
          foundByEmail = true;
          console.log('[AUTH] Found user by email:', userInfo.email);
        } catch (emailErr) {
          const emailError = emailErr as any;
          if (emailError.code === 'auth/user-not-found') {
            // Create new user
            console.log('[AUTH] Creating new user:', userInfo.email);
            try {
              firebaseUser = await firebaseAdmin.auth.createUser({
                uid: userInfo.sub,
                email: userInfo.email,
                displayName: userInfo.name,
              });
              userUid = userInfo.sub;
              console.log('[AUTH] Created new user');
            } catch (createErr) {
              console.error('[AUTH] Error creating user:', createErr);
              return NextResponse.json({ error: 'CreateUser failed' }, { status: 500 });
            }
          } else {
            console.error('[AUTH] Error getting user by email:', emailError);
            return NextResponse.json({ error: 'GetUserByEmail failed' }, { status: 500 });
          }
        }
      } else {
        console.error('[AUTH] Error getting user by ID:', error);
        return NextResponse.json({ error: 'GetUserBySub failed' }, { status: 500 });
      }
    }

    // Create or update the Firestore user document with firstName and lastName
    const db = getFirestore();
    const userRef = db.collection('users').doc(userUid);
    const userDoc = await userRef.get();
    if (!userDoc.exists) {
      await userRef.set({
        userId: userUid,
        email: userInfo.email,
        firstName,
        lastName,
        createdAt: new Date().toISOString(),
        subscriptionStatus: 'free',
        entryCount: 0,
        lastLoginAt: new Date().toISOString()
      });
    } else {
      // Update only if firstName or lastName is missing
      const userData = userDoc.data();
      const updates: Record<string, any> = {};
      if (!userData?.firstName) updates.firstName = firstName;
      if (!userData?.lastName) updates.lastName = lastName;
      if (Object.keys(updates).length > 0) {
        await userRef.update(updates);
      }
    }

    // Create a Firebase custom token for the user
    let customToken = null;
    try {
      customToken = await firebaseAdmin.auth.createCustomToken(userUid);
      console.log('[AUTH] Created custom token for user:', userUid);
    } catch (tokenError) {
      console.error('[AUTH] Failed to create custom token:', tokenError);
      return NextResponse.json({ error: 'Failed to create token' }, { status: 500 });
    }

    // Get device information
    const userAgent = request.headers.get('user-agent') || '';
    const isIOS = /iPad|iPhone|iPod/.test(userAgent);
    const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent);
    const isMobile = /iPhone|iPad|iPod|Android|Mobile/.test(userAgent);
    
    console.log('[AUTH] Device:', { isIOS, isSafari, isMobile });

    // Create a session ID
    const sessionId = crypto.randomBytes(32).toString('hex');
    
    // Store the session in Firestore
    try {
      const db = getFirestore();
      await db.collection('auth_sessions').doc(sessionId).set({
        token: customToken,
        userId: userUid,
        created: new Date().toISOString(),
        expires: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days
        deviceInfo: { isIOS, isSafari, isMobile }
      });
      
      console.log('[AUTH] Session created:', sessionId.substring(0, 8) + '...');
      
      // Set cookie with platform-specific settings
      const isNgrok = host.includes('ngrok');
      const isDevelopment = process.env.NODE_ENV === 'development';
      const useSecureFlag = !(isDevelopment && isNgrok);
      const cookieStr = `auth_session=${sessionId}; Path=/; HttpOnly; ${useSecureFlag ? 'Secure; ' : ''}SameSite=Lax; Max-Age=432000`;
      
      console.log('[AUTH] Setting cookie - secure flag:', useSecureFlag ? 'enabled' : 'disabled for ngrok dev');
      
      // Create redirect HTML
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Signing you in...</title>
          <style>
            body { 
              font-family: sans-serif;
              display: none; 
              text-align: center;
              padding-top: 40px;
            }
          </style>
          <script>
              try {
                localStorage.setItem('auth_loading_state', JSON.stringify({
                visible: true,
                msg: 'Almost there! Preparing your dashboard...',
                timestamp: Date.now()
              }));
            } catch (e) {}
            window.location.replace('/signin');
          </script>
        </head>
        <body>
          <noscript>
            <meta http-equiv="refresh" content="0;url=/signin">
          </noscript>
          <p>Redirecting you to your dashboard...</p>
        </body>
        </html>
      `;
      
      return new NextResponse(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Set-Cookie': cookieStr
        }
      });
    } catch (sessionError) {
      console.error('[AUTH] Failed to create session:', sessionError);
      return NextResponse.redirect(new URL('/signin?error=session_creation_failed', baseUrl));
    }
  } catch (error) {
    console.error('[AUTH] OAuth callback error:', error);
    return NextResponse.json({ error: 'OAuth callback failed' }, { status: 500 });
  }
}