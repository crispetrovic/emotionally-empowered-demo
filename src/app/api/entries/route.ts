export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import type { DocumentData } from 'firebase-admin/firestore';

// Helper function to convert to proper case
function toProperCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

// Function to check and create lesson 4 completion
async function checkAndCreateLesson4Completion(userId: string, entryCount: number) {
  try {
    console.log(`Checking lesson 4 completion for user ${userId} with ${entryCount} entries`);
    
    // Quick exit if we don't have enough entries to even bother
    if (entryCount < 7) {
      console.log(`Not enough entries (${entryCount}) to check for lesson 4 completion`);
      return;
    }
    
    // First check if there's already a lesson 4 completion to avoid duplicate processing
    const existingCompletionsRef = firebaseAdmin.db.collection('userChallenges')
      .where('userId', '==', userId)
      .where('lessonId', '==', 4);
    
    const existingCompletionsSnapshot = await existingCompletionsRef.get();
    
    if (!existingCompletionsSnapshot.empty) {
      console.log(`User ${userId} already has lesson 4 completion record - skipping`);
      return;
    }
    
    // Fetch all entries to count unique dates
    console.log(`Fetching entries for user ${userId} to count unique days`);
    
    try {
      const entriesRef = firebaseAdmin.db.collection(`users/${userId}/entries`);
      const entriesSnapshot = await entriesRef.get();
      
      // Process entries to get unique dates
      const uniqueDates = new Set();
      entriesSnapshot.forEach((doc: DocumentData) => {
        const entry = doc.data();
        if (entry.date || entry.timestamp) {
          // Use either date or timestamp, preferring date if available
          const dateStr = entry.date ? 
            (typeof entry.date === 'string' ? entry.date.split('T')[0] : new Date(entry.date).toISOString().split('T')[0]) : 
            new Date(entry.timestamp).toISOString().split('T')[0];
          uniqueDates.add(dateStr);
        }
      });
      
      console.log(`User ${userId} has entries on ${uniqueDates.size} unique days (need 7 for lesson 4 completion)`);
      
      // Only create completion record if user has entries on 7+ unique days
      if (uniqueDates.size < 7) {
        console.log(`Not enough unique days (${uniqueDates.size}) for lesson 4 completion`);
        return;
      }
      
      // Create a lesson 4 completion record
      console.log(`Creating lesson 4 completion record for user ${userId}`);
      const now = new Date();
      await firebaseAdmin.db.collection('userChallenges').add({
        userId: userId,
        lessonId: 4,
        completedAt: now.toISOString(),
        createdAt: now.toISOString()
      });
      
      console.log(`Successfully created lesson 4 completion record for user ${userId}`);
      
      // Also ensure lesson 5 will unlock properly by adding a flag
      await firebaseAdmin.db.collection('userSettings').doc(userId).set({
        lesson4Completed: true,
        lesson4CompletedAt: now.toISOString(),
        updatedAt: now.toISOString()
      }, { merge: true });
      
      console.log(`Added lesson4Completed flag to userSettings for user ${userId}`);
    } catch (entriesError) {
      console.error(`Error fetching entries for user ${userId}:`, entriesError);
      // Don't throw, just log and continue
    }
  } catch (error) {
    console.error(`Error creating lesson 4 completion for user ${userId}:`, error);
    // Don't throw, just log and continue
  }
}

// GET /api/entries
export async function GET(request: NextRequest) {
  try {
    // Get and verify the authorization token
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No authorization token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Check if this is part of the authentication flow
    const isAuthFlow = request.headers.get('x-auth-flow') === 'true';
    if (isAuthFlow) {
      console.log('Entries API request identified as part of authentication flow - skipping subscription check');
    }
    
    try {
      const decodedToken = await firebaseAdmin.verifyAuthToken(token);
      const userId = decodedToken.uid;
      console.log('Fetching entries for user:', userId);

      // Parse URL parameters
      const url = new URL(request.url);
      const view = url.searchParams.get('view');
      
      // For chart view, use different parameters than regular pagination
      let page = 1;
      let limit = 10;
      let since: string | null = null;
      let after: string | null = null;
      
      if (view === 'chart') {
        // Handle chart-specific parameters
        since = url.searchParams.get('since');
        after = url.searchParams.get('after');
        // For charts, use a stricter limit of 100 documents maximum
        limit = 100;
        console.log('Chart view requested with parameters:', { since, after, limit });
      } else {
        // For regular views, use pagination
        page = parseInt(url.searchParams.get('page') || '1', 10);
        limit = parseInt(url.searchParams.get('limit') || '10', 10);
        
        // Validate pagination parameters
        page = page > 0 ? page : 1;
        limit = limit > 0 && limit <= 100 ? limit : 10;
      }
      
      console.log(`Request parameters: view=${view}, page=${page}, limit=${limit}, since=${since}, after=${after}`);
      
      try {
        const entriesRef = firebaseAdmin.db.collection(`users/${userId}/entries`);
        console.log('Entries collection path:', `users/${userId}/entries`);
        
        // First get the total count if this is not a chart view
        let totalCount = 0;
        if (view !== 'chart') {
          const countSnapshot = await entriesRef.count().get();
          totalCount = countSnapshot.data().count;
          console.log('Total entries count:', totalCount);
        }
        
        // Calculate pagination
        const offset = (page - 1) * limit;
        
        // Build query based on view type
        let query = entriesRef.orderBy('timestamp', 'desc');
        
        // Add conditions for chart view
        if (view === 'chart') {
          if (since) {
            console.log('Filtering entries since date:', since);
            query = query.where('timestamp', '>=', since);
          }
          
          if (after) {
            console.log('Filtering entries after timestamp:', after);
            query = query.where('timestamp', '>', after);
          }
          
          // Always apply the limit
          query = query.limit(limit);
        } else {
          // Standard pagination for normal views
          query = query.limit(limit).offset(offset);
        }
        
        // Execute the query
        const snapshot = await query.get();
        console.log('Number of entries fetched:', snapshot.size);
        
        const entries = snapshot.docs.map((doc: DocumentData) => ({
          id: doc.id,
          ...doc.data()
        }));
        
        // Get user data for subscription status
        let userData = null;
        let subscriptionStatus = 'free';
        
        // Skip user data fetch during authentication flow to improve performance
        if (!isAuthFlow) {
          try {
            const userDoc = await firebaseAdmin.db.doc(`users/${userId}`).get();
            userData = userDoc.data();
            subscriptionStatus = userData?.subscriptionStatus || 'free';
          } catch (userError) {
            console.error('Error fetching user data:', userError);
            // Continue with default free status
          }
        } else {
          console.log('Skipping user data fetch during auth flow');
        }
        
        // Add user context to the response
        const responseContext = {
          userId,
          subscriptionStatus
        };

        // For chart view, return a flatter response structure
        if (view === 'chart') {
          console.log('Returning chart view entries response with', entries.length, 'entries');
          if (entries.length > 0) {
            console.log('Sample chart entry:', {
              id: entries[0].id,
              emotion: entries[0].emotion,
              timestamp: entries[0].timestamp,
              keys: Object.keys(entries[0])
            });
          }
          
          try {
            const jsonResponse = NextResponse.json(entries);
            return jsonResponse;
          } catch (jsonError) {
            console.error('Error creating JSON response for chart view:', jsonError);
            return NextResponse.json(
              { error: 'Failed to serialize response' },
              { status: 500 }
            );
          }
        }

        // For regular views, include pagination info
        return NextResponse.json({
          entries,
          pagination: {
            total: totalCount,
            page: page,
            limit: limit,
            totalPages: Math.ceil(totalCount / limit)
          },
          ...responseContext
        });
      } catch (dbError: any) {
        console.error('Database error:', dbError);
        return NextResponse.json(
          { error: `Database error: ${dbError.message}` },
          { status: 500 }
        );
      }
    } catch (authError: any) {
      console.error('Auth error:', authError);
      return NextResponse.json(
        { error: `Authentication failed: ${authError.message}` },
        { status: 401 }
      );
    }
  } catch (error: any) {
    console.error('Server error:', error);
    return NextResponse.json(
      { error: `Server error: ${error.message}` },
      { status: 500 }
    );
  }
}

// POST /api/entries
export async function POST(request: NextRequest) {
  try {
    // Get and verify the authorization token
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No authorization token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Check if this is part of the authentication flow
    const isAuthFlow = request.headers.get('x-auth-flow') === 'true';
    if (isAuthFlow) {
      console.log('Entries API request identified as part of authentication flow - skipping subscription check');
    }
    
    try {
      const decodedToken = await firebaseAdmin.verifyAuthToken(token);
      const userId = decodedToken.uid;
      console.log('Creating entry for user:', userId);

      try {
        const body = await request.json();
        const { emotion, summary, description, location, action } = body;
        console.log('Entry data:', { emotion, summary, description, location, action });

        // Get the user document to check subscription status and entry count
        const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
        const userData = userDoc.data() || {};
        console.log('User data for entry creation:', {
          userId,
          subscriptionStatus: userData.subscriptionStatus || 'free',
          entryCount: userData.entryCount || 0
        });

        // If the user doesn't have an active subscription and has reached the limit
        if (userData.subscriptionStatus !== 'active' && (userData.entryCount || 0) >= 5) {
          console.log('User has reached free entry limit');
          return NextResponse.json(
            { error: 'Free tier limit reached', needsUpgrade: true },
            { status: 403 }
          );
        }

        const timestamp = new Date().toISOString();
        const entryData = {
          emotion: toProperCase(emotion),
          summary,
          description,
          location,
          action,
          timestamp,
          date: timestamp,
          userId
        };

        // Create the entry
        const entryRef = await firebaseAdmin.db.collection(`users/${userId}/entries`).add(entryData);
        console.log('Created entry:', entryRef.id);

        // Update the user's entry count
        await firebaseAdmin.db.collection('users').doc(userId).update({
          entryCount: (userData.entryCount || 0) + 1,
          updatedAt: timestamp
        });

        // Check for lesson 4 completion
        await checkAndCreateLesson4Completion(userId, (userData.entryCount || 0) + 1);

        return NextResponse.json({
          id: entryRef.id,
          ...entryData
        });
      } catch (dbError: any) {
        console.error('Database error:', dbError);
        return NextResponse.json(
          { error: 'Failed to create entry', details: dbError.message },
          { status: 500 }
        );
      }
    } catch (authError: any) {
      console.error('Auth error:', authError);
      return NextResponse.json(
        { error: authError.message },
        { status: 401 }
      );
    }
  } catch (error: any) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 