/**
 * Enhanced Delete Session API Route
 * 
 * This endpoint removes the user's auth session from Firestore,
 * clears any session cookies, and performs comprehensive client-side
 * cleanup including IndexedDB persistence - ensuring complete logout
 * without affecting FCM tokens or service worker registrations.
 * 
 * [2025-01-11] Enhanced to solve "stuck logout" issues by adding:
 * - IndexedDB Firebase persistence clearing
 * - Comprehensive localStorage clearing with verification
 * - Enhanced cleanup process that preserves FCM functionality
 */

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import { cookies } from 'next/headers';
import { auth } from 'firebase-admin';
import firebaseAdmin from '@/lib/firebase-admin';
// [2025-01-05] Removed backend auth diagnostics import

export async function POST(request: NextRequest) {
  // Generate a unique ID for this logout flow to track through logs
  const logoutId = Math.random().toString(36).substring(2, 10);
  
  try {
    // Log the logout request
    // [2025-01-05] Removed backend auth diagnostics call
    // Get the session ID from cookies
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('auth_session')?.value;

    // Log what we found
    // [2025-01-05] Removed backend auth diagnostics call
let userId = null;

    if (sessionId) {
      try {
        // Get Firestore reference
        const db = getFirestore();
        
        // Get the session document
        const sessionDoc = await db.collection('auth_sessions').doc(sessionId).get();
        
        if (sessionDoc.exists) {
          const sessionData = sessionDoc.data();
          userId = sessionData?.userId;
          
          // Delete the session
          await db.collection('auth_sessions').doc(sessionId).delete();
          
          // Log success
    // [2025-01-05] Removed backend auth diagnostics call
// Also revoke any Firebase refresh tokens for this user
          if (userId) {
            try {
              await firebaseAdmin.auth.revokeRefreshTokens(userId);
    // [2025-01-05] Removed backend auth diagnostics call
} catch (revokeError) {
              console.error('[ENHANCED DELETE SESSION] Error revoking refresh tokens:', revokeError);
    // [2025-01-05] Removed backend auth diagnostics call
}
          }
        } else {
    // [2025-01-05] Removed backend auth diagnostics call
}
      } catch (dbError) {
        console.error('[ENHANCED DELETE SESSION] Firestore error:', dbError);
    // [2025-01-05] Removed backend auth diagnostics call
}
    }

    // Clear all session cookies
    const clearCookieHeaders = [
      'auth_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT',
      '__session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT',
      'firebase_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT'
    ];
    
    // Create enhanced HTML response that performs comprehensive cleanup
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Signing out...</title>
        <script>
          // Enhanced logout process with comprehensive cleanup
          console.log("🔒 ENHANCED LOGOUT: Starting comprehensive cleanup process");
          
          const logoutId = "${logoutId}";
          const startTime = Date.now();
          
          // Function to log cleanup steps
          function logStep(step, data = {}) {
            console.log(\`🔒 ENHANCED LOGOUT [\${step}]\`, {
              logoutId,
              timestamp: new Date().toISOString(),
              elapsedMs: Date.now() - startTime,
              ...data
            });
          }
          
          // Comprehensive Firebase localStorage keys to target
          const firebaseKeys = [
            'auth_state',
            'auth_token', 
            'auth_refresh_token',
            'auth_provider',
            'auth_loading_state',
            'firebase:host:emotionally-empowered.firebaseapp.com',
            'firebase:authUser:AIzaSyDgDUu1PRXDA80wjlBwzNA8-HNnefxNnlM:[DEFAULT]',
            'firebase:authTokenSyncURL:AIzaSyDgDUu1PRXDA80wjlBwzNA8-HNnefxNnlM:[DEFAULT]',
            'firebase:heartbeat:AIzaSyDgDUu1PRXDA80wjlBwz NA8-HNnefxNnlM:[DEFAULT]'
          ];
          
          // Function to capture current Firebase state
          async function captureFirebaseState() {
            try {
              const state = {
                localStorage: {},
                sessionStorage: {},
                cookies: {},
                indexedDb: null
              };
              
              // Check localStorage
              for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && (key.includes('firebase') || key.includes('auth'))) {
                  state.localStorage[key] = '[PRESENT]';
                }
              }
              
              // Check sessionStorage  
              for (let i = 0; i < sessionStorage.length; i++) {
                const key = sessionStorage.key(i);
                if (key && (key.includes('firebase') || key.includes('auth'))) {
                  state.sessionStorage[key] = '[PRESENT]';
                }
              }
              
              // Check cookies
              document.cookie.split(';').forEach(cookie => {
                const [name] = cookie.trim().split('=');
                if (name && (name.includes('firebase') || name.includes('auth'))) {
                  state.cookies[name] = '[PRESENT]';
                }
              });
              
              // Check IndexedDB (with timeout)
              try {
                state.indexedDb = await new Promise((resolve) => {
                  const request = indexedDB.open('firebaseLocalStorageDb');
                  request.onsuccess = (event) => {
                    const db = event.target.result;
                    const stores = Array.from(db.objectStoreNames);
                    db.close();
                    resolve({ exists: true, stores });
                  };
                  request.onerror = () => resolve({ exists: false, error: 'Could not access' });
                  setTimeout(() => resolve({ exists: false, error: 'Timeout' }), 1000);
                });
              } catch (e) {
                state.indexedDb = { exists: false, error: String(e) };
              }
              
              return state;
            } catch (e) {
              return { error: String(e) };
            }
          }
          
          // Enhanced cleanup function
          async function performEnhancedCleanup() {
            logStep("cleanup_start");
            
            // Capture state before cleanup
            const beforeState = await captureFirebaseState();
            logStep("state_before_cleanup", {
              localStorageKeys: Object.keys(beforeState.localStorage || {}),
              sessionStorageKeys: Object.keys(beforeState.sessionStorage || {}),
              cookieKeys: Object.keys(beforeState.cookies || {}),
              indexedDbExists: beforeState.indexedDb?.exists
            });
            
            // STEP 1: Firebase SDK signout (if available)
            try {
              if (window.firebase && window.firebase.auth) {
                logStep("firebase_signout_attempt");
                await window.firebase.auth().signOut();
                logStep("firebase_signout_success");
              }
            } catch(e) {
              logStep("firebase_signout_error", { error: String(e) });
            }
            
            // STEP 2: Clear localStorage (comprehensive)
            let localStorageCleared = 0;
            try {
              logStep("localstorage_clear_start", { itemCount: localStorage.length });
              
              // First clear known Firebase keys individually
              firebaseKeys.forEach(key => {
                try {
                  if (localStorage.getItem(key) !== null) {
                    localStorage.removeItem(key);
                    localStorageCleared++;
                  }
                } catch(e) {}
              });
              
              // Then scan for any remaining Firebase/auth keys
              const remainingKeys = [];
              for (let i = localStorage.length - 1; i >= 0; i--) {
                const key = localStorage.key(i);
                if (key && (key.includes('firebase') || key.includes('auth'))) {
                  remainingKeys.push(key);
                  try {
                    localStorage.removeItem(key);
                    localStorageCleared++;
                  } catch(e) {}
                }
              }
              
              logStep("localstorage_cleared", { 
                keysCleared: localStorageCleared,
                remainingKeys: remainingKeys.length
              });
            } catch(e) {
              logStep("localstorage_error", { error: String(e) });
            }
            
            // STEP 3: Clear sessionStorage
            try {
              logStep("sessionstorage_clear_start", { itemCount: sessionStorage.length });
              sessionStorage.clear();
              logStep("sessionstorage_cleared");
            } catch(e) {
              logStep("sessionstorage_error", { error: String(e) });
            }
            
            // STEP 4: Clear client-side cookies
            let cookiesCleared = 0;
            try {
              logStep("cookies_clear_start");
              document.cookie.split(';').forEach(cookie => {
                const [name] = cookie.trim().split('=');
                if (name) {
                  // Clear with multiple domain/path combinations
                  document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;';
                  document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=' + window.location.hostname;
                  cookiesCleared++;
                }
              });
              logStep("cookies_cleared", { cookiesCleared });
            } catch(e) {
              logStep("cookies_error", { error: String(e) });
            }
            
            // STEP 5: Delete Firebase IndexedDB (THE KEY ADDITION)
            try {
              logStep("indexeddb_delete_start");
              
              // Delete the main Firebase persistence database
              const deleteRequest = indexedDB.deleteDatabase('firebaseLocalStorageDb');
              
              await new Promise((resolve, reject) => {
                deleteRequest.onsuccess = () => {
                  logStep("indexeddb_deleted_success");
                  resolve(true);
                };
                deleteRequest.onerror = (event) => {
                  logStep("indexeddb_delete_error", { error: String(event) });
                  resolve(false); // Don't fail the whole process
                };
                deleteRequest.onblocked = () => {
                  logStep("indexeddb_delete_blocked");
                  resolve(false);
                };
                // Timeout after 3 seconds
                setTimeout(() => {
                  logStep("indexeddb_delete_timeout");
                  resolve(false);
                }, 3000);
              });
            } catch(e) {
              logStep("indexeddb_delete_exception", { error: String(e) });
            }
            
            // STEP 6: Hide loading overlays
            try {
              window.dispatchEvent(new Event('auth:loading:hide'));
              logStep("loading_overlay_hidden");
            } catch(e) {
              logStep("loading_overlay_error", { error: String(e) });
            }
            
            // STEP 7: Verification - check cleanup success
            setTimeout(async () => {
              const afterState = await captureFirebaseState();
              const verification = {
                localStorageKeysRemaining: Object.keys(afterState.localStorage || {}),
                sessionStorageKeysRemaining: Object.keys(afterState.sessionStorage || {}),
                cookieKeysRemaining: Object.keys(afterState.cookies || {}),
                indexedDbStillExists: afterState.indexedDb?.exists
              };
              
              logStep("cleanup_verification", verification);
              
              // Log if cleanup wasn't complete
              const incomplete = verification.localStorageKeysRemaining.length > 0 || 
                               verification.indexedDbStillExists === true;
              
              if (incomplete) {
                logStep("cleanup_incomplete_warning", {
                  persistentKeys: verification.localStorageKeysRemaining,
                  indexedDbPersists: verification.indexedDbStillExists
                });
              } else {
                logStep("cleanup_complete_success");
              }
            }, 1500);
          }
          
          // Start the enhanced cleanup process
          performEnhancedCleanup();
          
          // Redirect after cleanup
          logStep("redirect_scheduled");
          setTimeout(() => {
            const timestamp = Date.now();
            logStep("redirect_execution", { timestamp });
            window.location.replace('/signin?enhanced_logout=' + timestamp);
          }, 2000); // Give extra time for IndexedDB operations
          
        </script>
        <style>
          body {
            font-family: system-ui, -apple-system, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            background: #f9f7fc;
          }
          .container {
            max-width: 450px;
            padding: 30px;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            text-align: center;
          }
          .icon {
            width: 64px;
            height: 64px;
            border-radius: 50%;
            background: #8b5cf6;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 28px;
          }
          .progress {
            width: 100%;
            height: 4px;
            background: #e5e7eb;
            border-radius: 2px;
            overflow: hidden;
            margin: 20px 0;
          }
          .progress-bar {
            width: 60%;
            height: 100%;
            background: #8b5cf6;
            animation: loading 2s infinite;
          }
          @keyframes loading {
            0% { transform: translateX(-100%); }
            50% { transform: translateX(100%); }
            100% { transform: translateX(-100%); }
          }
          h2 { color: #4b5563; margin-bottom: 12px; }
          p { color: #6b7280; margin-bottom: 20px; }
          .note { color: #9ca3af; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">🔒</div>
          <h2>Enhanced Sign Out</h2>
          <p>Performing comprehensive session cleanup...</p>
          <div class="progress">
            <div class="progress-bar"></div>
          </div>
          <p class="note">This includes clearing all authentication data while preserving your notification preferences.</p>
        </div>
      </body>
      </html>
    `;

    // Return response with comprehensive cookie clearing headers
    const headers = new Headers({
      'Content-Type': 'text/html; charset=utf-8'
    });
    
    // Add multiple Set-Cookie headers
    clearCookieHeaders.forEach(cookie => {
      headers.append('Set-Cookie', cookie);
    });
    
    return new NextResponse(html, {
      status: 200,
      headers
    });
  } catch (error) {
    console.error('[ENHANCED DELETE SESSION] Error:', error);
    // [2025-01-05] Removed backend auth diagnostics call
// Even on error, clear cookies and perform basic cleanup
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Error during sign-out</title>
        <script>
          // Fallback cleanup on error
          try { localStorage.clear(); } catch(e) {}
          try { sessionStorage.clear(); } catch(e) {}
          try { indexedDB.deleteDatabase('firebaseLocalStorageDb'); } catch(e) {}
          
          document.cookie.split(';').forEach(cookie => {
            const [name] = cookie.trim().split('=');
            document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;';
          });
          
          setTimeout(() => {
            window.location.replace('/signin?logout_error=1&t=' + Date.now());
          }, 1500);
        </script>
      </head>
      <body style="font-family: system-ui, sans-serif; text-align: center; padding-top: 40px;">
        <h2>Error During Sign-Out</h2>
        <p>There was a problem, but we're completing the sign-out process...</p>
      </body>
      </html>
    `;
    
    return new NextResponse(html, {
      status: 500,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Set-Cookie': 'auth_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT'
      }
    });
  }
} 