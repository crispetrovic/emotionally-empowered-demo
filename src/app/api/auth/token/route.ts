/**
 * Token Retrieval API Endpoint
 * 
 * UPDATED 2025-05-20: This endpoint is maintained for backwards compatibility only.
 * The current Google SSO implementation uses direct token passing in URL parameters
 * rather than the session-based approach that would utilize this endpoint.
 * 
 * UPDATED 2025-05-20: Added support for base64-encoded tokens for mobile compatibility.
 */

import { NextRequest, NextResponse } from 'next/server';
import { retrieveSession } from '@/lib/auth/session-store';
// [2025-01-05] Removed backend auth diagnostics import
import fs from 'fs';
import path from 'path';

// Set up emergency logging directory
const TOKEN_DEBUG_DIR = path.join(process.cwd(), 'token-debug-logs');
try {
  if (!fs.existsSync(TOKEN_DEBUG_DIR)) {
    fs.mkdirSync(TOKEN_DEBUG_DIR, { recursive: true });
    console.log(`[TOKEN API] Created token debug directory: ${TOKEN_DEBUG_DIR}`);
  }
} catch (error) {
  console.error(`[TOKEN API] Error creating token debug directory: ${error}`);
}

// Emergency debug logging function
function emergencyTokenLog(message: string, data: any = {}) {
  try {
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    const filename = `token-debug_${timestamp.split('.')[0]}.json`;
    const filePath = path.join(TOKEN_DEBUG_DIR, filename);
    
    // Safely convert data to string
    let dataString;
    try {
      dataString = JSON.stringify({ message, timestamp: new Date().toISOString(), ...data }, null, 2);
    } catch (jsonError) {
      dataString = JSON.stringify({ 
        message, 
        timestamp: new Date().toISOString(), 
        error: 'Failed to stringify data',
        errorDetail: String(jsonError)
      }, null, 2);
    }
    
    fs.writeFileSync(filePath, dataString);
    console.log(`[TOKEN API] Emergency log saved to ${filePath}`);
  } catch (logError) {
    console.error(`[TOKEN API] Failed to write emergency log: ${logError}`);
  }
}

// In-memory session store (would be Redis in production)
interface TokenSession {
  token: string;
  created: number;
  expires: number;
  userId: string;
  ipAddress?: string;
}

// Helper to get token from a session
function getTokenFromSession(sessionId: string): TokenSession | null {
  if (!global.TOKEN_SESSIONS || !global.TOKEN_SESSIONS[sessionId]) {
    return null;
  }
  
  const session = global.TOKEN_SESSIONS[sessionId];
  
  // Check if expired
  if (Date.now() > session.expires) {
    delete global.TOKEN_SESSIONS[sessionId];
    return null;
  }
  
  return session;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let baseUrl = '';
  let sessionId = '';
  let requestBody = '';
  
  try {
    baseUrl = new URL(request.url).origin;
    
    // Get the request IP for logging
    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      'unknown';
    
    console.log(`[TOKEN API] Request received from ${ipAddress}`);
    emergencyTokenLog('Request received', { ipAddress, headers: Object.fromEntries(request.headers.entries()) });
    
    // Get raw request body first
    requestBody = await request.text();
    emergencyTokenLog('Raw request body', { bodyLength: requestBody.length, bodyPreview: requestBody.substring(0, 100) });
    
    // Parse the JSON with error handling
    let body;
    if (!requestBody || requestBody.trim() === '') {
      console.error('[TOKEN API] Empty request body');
      emergencyTokenLog('Empty request body');
      return NextResponse.json(
        { error: 'Empty request body', success: false },
        { status: 400 }
      );
    }
    
    try {
      body = JSON.parse(requestBody);
    } catch (jsonError) {
      console.error('[TOKEN API] Failed to parse request JSON:', jsonError);
      emergencyTokenLog('JSON parse error', { error: String(jsonError), requestBody });
      return NextResponse.json(
        { error: 'Invalid JSON in request body', success: false },
        { status: 400 }
      );
    }
    
    // Extract session ID
    sessionId = body.sessionId;
    
    if (!sessionId) {
      console.log('[TOKEN API] Missing session ID in request');
      emergencyTokenLog('Missing session ID', { body });
      
      // Log failure
      // [2025-01-05] Removed backend auth diagnostics call
      return NextResponse.json(
        { error: 'Missing session ID', success: false },
        { status: 400 }
      );
    }
    
    console.log(`[TOKEN API] Retrieving session: ${sessionId}`);
    emergencyTokenLog('Retrieving session', { sessionId });
    
    const session = getTokenFromSession(sessionId);
    
    if (!session) {
      console.log(`[TOKEN API] Invalid or expired session: ${sessionId}`);
      emergencyTokenLog('Invalid or expired session', { sessionId });
      
      // Log failure
      // [2025-01-05] Removed backend auth diagnostics call
      return NextResponse.json(
        { error: 'Invalid or expired session', success: false },
        { status: 404 }
      );
    }
    
    // Check if the IP matches for additional security (optional)
    const sessionIp = session.ipAddress;
    if (sessionIp && sessionIp !== 'unknown' && ipAddress !== 'unknown' && sessionIp !== ipAddress) {
      console.warn(`[TOKEN API] IP mismatch: session created from ${sessionIp}, request from ${ipAddress}`);
      emergencyTokenLog('IP mismatch', { sessionIp, requestIp: ipAddress, sessionId });
      
      // Log suspicious activity but still return the token
      // [2025-01-05] Removed backend auth diagnostics call
    }
    
    const processingTime = Date.now() - startTime;
    console.log(`[TOKEN API] Successfully retrieved token for user ${session.userId} in ${processingTime}ms`);
    emergencyTokenLog('Token retrieval success', {
      sessionId,
      userId: session.userId,
      tokenLength: session.token.length,
      processingTime
    });
    
    // Log success
    // [2025-01-05] Removed backend auth diagnostics call
    // Single-use session - remove after retrieval
    delete global.TOKEN_SESSIONS[sessionId];
    
    // Return token
    return NextResponse.json({
      token: session.token,
      userId: session.userId,
      success: true,
      processingTime
    });
  } catch (error) {
    const processingTime = Date.now() - startTime;
    console.error(`[TOKEN API] Error processing request after ${processingTime}ms:`, error);
    emergencyTokenLog('Fatal error in token retrieval', {
      error: String(error),
      stack: (error as Error)?.stack,
      sessionId,
      requestBody,
      processingTime
    });
    
    // Log error
    try {
      // [2025-01-05] Removed backend auth diagnostics call
    } catch (logError) {
      console.error('[TOKEN API] Error logging to backend diag:', logError);
    }
    
    return NextResponse.json(
      { error: 'Failed to retrieve token', success: false, details: String(error) },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session');
  const isEncoded = url.searchParams.get('encoded') === 'true';
  
  if (!sessionId) {
    return NextResponse.json({ error: 'Missing session parameter' }, { status: 400 });
  }

  try {
    console.log(`[TOKEN ENDPOINT] Retrieving token for session: ${sessionId}`);
    const session = retrieveSession(sessionId);
    
    if (!session || !session.token) {
      console.error(`[TOKEN ENDPOINT] Session not found or token missing: ${sessionId}`);
      // [2025-01-05] Removed backend auth diagnostics call
      return NextResponse.json({ error: 'Session not found or expired' }, { status: 404 });
    }
    
    console.log(`[TOKEN ENDPOINT] Successfully retrieved token for session: ${sessionId}`);
    // [2025-01-05] Removed backend auth diagnostics call
    let token = session.token;
    
    // If requested encoded, encode the token using base64
    if (isEncoded) {
      token = Buffer.from(token).toString('base64');
      console.log(`[TOKEN ENDPOINT] Returning base64-encoded token for mobile compatibility`);
    }
    
    return NextResponse.json({ token });
  } catch (error) {
    console.error(`[TOKEN ENDPOINT] Error retrieving token:`, error);
    // [2025-01-05] Removed backend auth diagnostics call
    return NextResponse.json({ error: 'Failed to retrieve token' }, { status: 500 });
  }
} 