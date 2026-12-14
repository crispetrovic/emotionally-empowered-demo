import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function GET(request: NextRequest) {
  // Dynamically determine the base URL from the request
  const protocol = request.headers.get('x-forwarded-proto') || 'http';
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const baseUrl = `${protocol}://${host}`;

  // Construct the redirect URI for the callback
  const redirectUri = `${baseUrl}/api/auth/google/callback`;
  
  // Generate a secure state parameter for CSRF protection
  const state = crypto.randomBytes(16).toString('hex');

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_OAUTH_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'consent',
    state, // Use secure random state for CSRF protection
  });
  
  // Build the Google OAuth URL
  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  
  // Create an HTML response with a script that sets up the loading state before redirecting
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Connecting to Google...</title>
      <style>
        body { 
          font-family: sans-serif;
          display: none; 
        }
      </style>
      <script>
        // Set loading state in localStorage before redirecting
        try {
          localStorage.setItem('auth_loading_state', JSON.stringify({
            visible: true,
            msg: 'Connecting to Google...',
            timestamp: Date.now()
          }));
          
          // Redirect after a short delay to ensure loading state is set
          setTimeout(function() {
            window.location.href = "${googleAuthUrl}";
          }, 100);
        } catch (e) {
          // If localStorage fails, redirect immediately
          window.location.href = "${googleAuthUrl}";
        }
      </script>
    </head>
    <body>
      <noscript>
        <meta http-equiv="refresh" content="0;url=${googleAuthUrl}">
      </noscript>
      <p>Redirecting to Google...</p>
    </body>
    </html>
  `;
  
  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8'
    }
  });
} 