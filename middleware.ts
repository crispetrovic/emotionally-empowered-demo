import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// All auth checks will be handled client-side directly in the app
// This middleware is simplified to handle only basic redirects

// Auth-related routes that should show the auth layout
const AUTH_ROUTES = ['/signin', '/signup', '/forgot-password'];

// Public routes that don't require authentication but aren't auth-related
const PUBLIC_ROUTES = ['/', '/privacy', '/terms'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  console.log('[Middleware ROOT] Processing path:', pathname);

  // SETTINGS PAGE: Completely bypass ALL checks and redirects
  // This prevents any redirection for the settings page regardless of auth state
  if (pathname.startsWith('/settings')) {
    console.log('[Middleware ROOT] Settings page detected, COMPLETELY BYPASSING ALL CHECKS');
    return NextResponse.next();
  }
  
  // Skip middleware for API routes and static assets
  if (pathname.startsWith('/api/') || 
      pathname.startsWith('/_next/') || 
      pathname === '/favicon.ico') {
    return NextResponse.next();
  }

  // Allow all routes - protection will be handled client-side in the React app
  console.log('[Middleware ROOT] Processing path client-side:', pathname);
  return NextResponse.next();
}

export const config = {
  // Exclude _next/static, _next/image, favicon.ico from middleware
  matcher: [
    /*
     * Match all request paths except for:
     * 1. /_next/ (Next.js internals)
     * 2. /favicon.ico, /assets/ (static files)
     */
    '/((?!_next/static|_next/image|favicon.ico|assets).*)',
  ],
}; 