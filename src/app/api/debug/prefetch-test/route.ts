import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Debug endpoint to test the prefetch mechanism
 * Returns a successful response with some test data
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  
  // Log authorization information
  console.log('[PrefetchTest] Request received');
  console.log('[PrefetchTest] Auth header present:', !!authHeader);
  
  // Return a 401 if no auth header to simulate the real APIs
  if (!authHeader?.startsWith('Bearer ')) {
    console.log('[PrefetchTest] No auth token provided');
    return NextResponse.json(
      { error: 'No token provided' },
      { status: 401 }
    );
  }
  
  const token = authHeader.split('Bearer ')[1];
  console.log('[PrefetchTest] Token length:', token.length);
  
  // Return successful response with debug data
  return NextResponse.json({
    success: true,
    message: 'Prefetch test successful',
    timestamp: new Date().toISOString(),
    userData: {
      id: 'test-user-id',
      name: 'Test User',
      email: 'test@example.com',
      preferences: {
        theme: 'light',
        notifications: true
      }
    }
  });
} 