import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Use the one from the environment if available
const FIREBASE_PROJECT = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'emotionally-empowered';
const FIREBASE_APP_DOMAIN = `${FIREBASE_PROJECT}.firebaseapp.com`;

// Log values for debugging
console.log('[Auth Proxy] Configuration:', {
  firebaseProject: FIREBASE_PROJECT,
  firebaseDomain: FIREBASE_APP_DOMAIN,
  currentDomain: process.env.NEXT_PUBLIC_DOMAIN
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params;
  const path = resolvedParams.path.join('/');
  const url = new URL(request.url);
  const targetUrl = `https://${FIREBASE_APP_DOMAIN}/__/auth/${path}${url.search}`;
  
  console.log(`[Auth Proxy] Forwarding GET request to: ${targetUrl}`);
  console.log(`[Auth Proxy] Request headers:`, Object.fromEntries(request.headers.entries()));
  
  try {
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        ...Object.fromEntries(request.headers),
        host: FIREBASE_APP_DOMAIN,
      },
    });

    console.log(`[Auth Proxy] Response status:`, response.status);
    console.log(`[Auth Proxy] Response headers:`, Object.fromEntries(response.headers.entries()));

    const responseData = await response.text();
    
    const headers = new Headers();
    response.headers.forEach((value, key) => {
      headers.set(key, value);
    });
    
    // Set CORS headers to allow same-origin requests
    headers.set('Access-Control-Allow-Origin', url.origin);
    headers.set('Access-Control-Allow-Credentials', 'true');
    
    return new NextResponse(responseData, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (error) {
    console.error(`[Auth Proxy] Error forwarding GET request:`, error);
    return new NextResponse(JSON.stringify({ error: 'Proxy error' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': url.origin,
        'Access-Control-Allow-Credentials': 'true',
      },
    });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params;
  const path = resolvedParams.path.join('/');
  const url = new URL(request.url);
  const targetUrl = `https://${FIREBASE_APP_DOMAIN}/__/auth/${path}${url.search}`;
  
  console.log(`[Auth Proxy] Forwarding POST request to: ${targetUrl}`);
  
  try {
    const body = await request.text();
    
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        ...Object.fromEntries(request.headers),
        host: FIREBASE_APP_DOMAIN,
        'Content-Type': 'application/json',
      },
      body,
    });

    const responseData = await response.text();
    
    const headers = new Headers();
    response.headers.forEach((value, key) => {
      headers.set(key, value);
    });
    
    // Set CORS headers to allow same-origin requests
    headers.set('Access-Control-Allow-Origin', url.origin);
    headers.set('Access-Control-Allow-Credentials', 'true');
    
    return new NextResponse(responseData, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (error) {
    console.error(`[Auth Proxy] Error forwarding POST request:`, error);
    return new NextResponse(JSON.stringify({ error: 'Proxy error' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': url.origin,
        'Access-Control-Allow-Credentials': 'true',
      },
    });
  }
}

export async function OPTIONS(request: NextRequest) {
  const url = new URL(request.url);
  
  const headers = new Headers({
    'Access-Control-Allow-Origin': url.origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '86400',
  });
  
  return new NextResponse(null, { status: 204, headers });
} 