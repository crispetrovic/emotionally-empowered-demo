import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Mock user data endpoint to bypass Firebase issues
 * This provides a consistent user data response for development
 */
export async function GET(request: NextRequest) {
  // Check for auth header to maintain security pattern
  const authHeader = request.headers.get('authorization');
  
  console.log('[MockUser] Request received');
  console.log('[MockUser] Auth header present:', !!authHeader);
  
  if (!authHeader?.startsWith('Bearer ')) {
    console.log('[MockUser] No auth token provided');
    return NextResponse.json(
      { error: 'No token provided' },
      { status: 401 }
    );
  }
  
  // Return mock user data
  return NextResponse.json({
    userData: {
      uid: 'mock-user-id',
      email: 'user@example.com',
      displayName: 'User Example',
      createdAt: new Date().toISOString(),
      subscriptionStatus: 'free',
      entryCount: 5,
      currentVibe: 'Happy',
      vibeUpdatedAt: new Date().toISOString(),
      preferences: {
        theme: 'light',
        notifications: true
      }
    }
  });
} 