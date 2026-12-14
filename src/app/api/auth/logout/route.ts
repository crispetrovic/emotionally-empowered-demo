/**
 * Logout API Route
 * This endpoint clears all auth-related cookies and provides an HTML page
 * that performs a complete client-side reset of the auth state
 */

import { NextRequest, NextResponse } from 'next/server';
// [2025-01-05] Removed backend auth diagnostics import

export async function POST(request: NextRequest) {
  try {
    // Log the logout request
    // [2025-01-05] Removed backend auth diagnostics call
// Clear the auth session cookie by setting it to expire in the past
    const cookieStr = `auth_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    // [2025-01-05] Removed backend auth diagnostics call
// Return an HTML page that completely resets auth state
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Signing out...</title>
        <style>
          body {
            font-family: system-ui, -apple-system, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            background: white;
          }
          .message {
            text-align: center;
            color: #7c3aed;
          }
        </style>
        <script type="module">
          // Import the resetAuth utility
          import { resetAuthAndRedirect } from '/resetAuth.js';
          
          // Call the utility when the page loads
          document.addEventListener('DOMContentLoaded', () => {
            // Wait 1 second to ensure everything is loaded
            setTimeout(() => {
              // If the utility is available, use it
              if (typeof resetAuthAndRedirect === 'function') {
                resetAuthAndRedirect();
              } else {
                // Fallback if import fails
                fallbackReset();
              }
            }, 1000);
          });
          
          // Fallback reset implementation
          function fallbackReset() {
            // Clear all auth-related localStorage items
            const authItems = [
              'auth_state',
              'auth_token',
              'auth_refresh_token',
              'auth_provider',
              'auth_loading_state',
              'firebase:host:emotionally-empowered.firebaseapp.com',
              'firebase:authUser:AIzaSyDgDUu1PRXDA80wjlBwzNA8-HNnefxNnlM:[DEFAULT]'
            ];
            
            // Clear each item individually
            authItems.forEach(item => {
              try { localStorage.removeItem(item); } catch(e) {}
            });
            
            // Also try to clear Firebase-related cookies
            document.cookie.split(';').forEach(cookie => {
              const [name] = cookie.trim().split('=');
              if (name.includes('firebase') || name.includes('auth') || name.includes('session')) {
                document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;';
              }
            });
            
            // Hide any loading overlay
            try {
              window.dispatchEvent(new Event('auth:loading:hide'));
            } catch(e) {}
            
            // Redirect to signin
            window.location.replace('/signin?reset=' + Date.now());
          }
          
          // Run the fallback immediately as a safeguard
          if (document.readyState === 'complete' || document.readyState === 'interactive') {
            fallbackReset();
          }
        </script>
      </head>
      <body>
        <div class="message">
          <h2>Signing you out...</h2>
          <p>Please wait while we complete the sign-out process.</p>
        </div>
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
  } catch (error) {
    // Log any errors
    // [2025-01-05] Removed backend auth diagnostics call
// Even on error, return an HTML page that attempts to reset state
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Signing out...</title>
        <script>
          // Try to clear auth state and redirect
          try {
            // Clear local storage items
            const items = ['auth_loading_state', 'auth_state', 'auth_token', 'auth_refresh_token', 'auth_provider'];
            items.forEach(item => {
              localStorage.removeItem(item);
            });
            
            // Clear auth cookies
            document.cookie.split(';').forEach(cookie => {
              const [name] = cookie.trim().split('=');
              if (name.includes('firebase') || name.includes('auth') || name.includes('session')) {
                document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;';
              }
            });
          } catch(e) {
            console.error("Error during logout cleanup:", e);
          }
          
          // Redirect to signin
          setTimeout(function() {
            window.location.replace('/signin?reset=' + Date.now());
          }, 500);
        </script>
      </head>
      <body>
        <div style="text-align: center; margin-top: 100px; font-family: sans-serif;">
          <p>Signing you out...</p>
        </div>
      </body>
      </html>
    `;
    
    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Set-Cookie': `auth_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
      }
    });
  }
} 