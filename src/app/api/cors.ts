import { NextResponse, NextRequest } from 'next/server';

/**
 * Utility function to handle CORS for API routes
 * This allows your API to work with the ngrok tunnel during development
 * 
 * @param request The incoming request
 * @param response The response to modify with CORS headers
 */
export async function addCorsHeaders(request: NextRequest, response: NextResponse): Promise<NextResponse> {
  // Get the request origin
  const origin = request.headers.get('origin') || '';
  
  // Check if origin is from localhost or ngrok
  const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:3003',
    'https://emotionally-empowered.com',
  ];
  
  // If it's an ngrok domain or allowed origin, add it to the allowed list
  if (origin.includes('ngrok-free.app') || allowedOrigins.includes(origin)) {
    console.log(`[CORS] Allowing origin: ${origin}`);
    
    // Clone the response to add headers
    const corsResponse = NextResponse.json(
      response.json ? await response.json() : {},
      { status: response.status, statusText: response.statusText }
    );
    
    // Add CORS headers
    corsResponse.headers.set('Access-Control-Allow-Origin', origin);
    corsResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
    corsResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    return corsResponse;
  }
  
  return response;
}

/**
 * Handle CORS preflight requests
 */
export function handleCorsPreflightRequest(request: NextRequest) {
  // Get the request origin
  const origin = request.headers.get('origin') || '';
  
  // Check if origin is from localhost or ngrok
  const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:3003',
    'https://emotionally-empowered.com',
  ];
  
  // If it's an ngrok domain or allowed origin, handle preflight
  if (origin.includes('ngrok-free.app') || allowedOrigins.includes(origin)) {
    const response = new NextResponse(null, { status: 204 });
    
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    response.headers.set('Access-Control-Max-Age', '86400');
    
    return response;
  }
  
  return new NextResponse(null, { status: 204 });
} 