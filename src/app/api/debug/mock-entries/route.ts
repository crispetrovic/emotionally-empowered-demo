import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Mock entries endpoint to bypass Firebase issues
 * This provides consistent entries data for development
 */
export async function GET(request: NextRequest) {
  // Check for auth header to maintain security pattern
  const authHeader = request.headers.get('authorization');
  
  console.log('[MockEntries] Request received');
  console.log('[MockEntries] Auth header present:', !!authHeader);
  
  if (!authHeader?.startsWith('Bearer ')) {
    console.log('[MockEntries] No auth token provided');
    return NextResponse.json(
      { error: 'No token provided' },
      { status: 401 }
    );
  }
  
  // Create mock entries
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  
  const twoDaysAgo = new Date(now);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
  
  // Return array of entries directly
  return NextResponse.json([
    {
      id: 'entry-1',
      emotion: 'Happy',
      summary: 'Feeling good today',
      description: 'Had a productive day and accomplished my goals',
      location: 'Home',
      timestamp: now.toISOString(),
      date: now.toISOString()
    },
    {
      id: 'entry-2',
      emotion: 'Anxious',
      summary: 'Worried about meeting',
      description: 'Upcoming presentation making me nervous',
      location: 'Work',
      timestamp: yesterday.toISOString(),
      date: yesterday.toISOString()
    },
    {
      id: 'entry-3',
      emotion: 'Calm',
      summary: 'Peaceful weekend',
      description: 'Spent time in nature and felt relaxed',
      location: 'Park',
      timestamp: twoDaysAgo.toISOString(),
      date: twoDaysAgo.toISOString()
    }
  ]);
} 