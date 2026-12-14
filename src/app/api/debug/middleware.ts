import { NextRequest, NextResponse } from 'next/server';

/**
 * Debug middleware to log details about API requests and responses
 * 
 * This middleware intercepts API requests, logs details about them, and then
 * allows them to continue. It's particularly useful for debugging issues with
 * authorization headers, token validation, and response status codes.
 */
export async function middleware(request: NextRequest) {
  const requestId = Math.random().toString(36).substring(7);
  const startTime = Date.now();
  const url = request.nextUrl.toString();
  
  // Log request details
  console.log(`[Debug][${requestId}] Request: ${request.method} ${url}`);
  
  // Log authorization header (redacted)
  const authHeader = request.headers.get('authorization');
  console.log(`[Debug][${requestId}] Authorization header present: ${!!authHeader}`);
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    console.log(`[Debug][${requestId}] Token length: ${token.length}`);
    console.log(`[Debug][${requestId}] Token prefix: ${token.substring(0, 10)}...`);
  }
  
  // Continue with the request
  const response = NextResponse.next();
  
  // Can't log response details due to NextResponse.next() behavior
  // But we can add a header to indicate the request was processed through our middleware
  response.headers.set('X-Debug-Middleware', requestId);
  
  const duration = Date.now() - startTime;
  console.log(`[Debug][${requestId}] Request processing took ${duration}ms`);
  
  return response;
}

export const config = {
  matcher: '/api/:path*',
}; 