import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import type { DocumentData } from 'firebase-admin/firestore';

// Function to check and create lesson 4 completion - same logic as before
async function checkAndCreateLesson4Completion(userId: string, entryCount: number) {
  try {
    console.log(`[Background] Checking lesson 4 completion for user ${userId} with ${entryCount} entries`);
    
    if (entryCount < 7) {
      console.log(`[Background] Not enough entries (${entryCount}) to check for lesson 4 completion`);
      return;
    }
    
    const existingCompletionsRef = firebaseAdmin.db.collection('userChallenges')
      .where('userId', '==', userId)
      .where('lessonId', '==', 4);
    
    const existingCompletionsSnapshot = await existingCompletionsRef.get();
    
    if (!existingCompletionsSnapshot.empty) {
      console.log(`[Background] User ${userId} already has lesson 4 completion record - skipping`);
      return;
    }
    
    console.log(`[Background] Fetching entries for user ${userId} to count unique days`);
    
    try {
      const entriesRef = firebaseAdmin.db.collection(`users/${userId}/entries`);
      const entriesSnapshot = await entriesRef.get();
      
      const uniqueDates = new Set();
      entriesSnapshot.forEach((doc: DocumentData) => {
        const entry = doc.data();
        if (entry.date || entry.timestamp) {
          const dateStr = entry.date ? 
            (typeof entry.date === 'string' ? entry.date.split('T')[0] : new Date(entry.date).toISOString().split('T')[0]) : 
            new Date(entry.timestamp).toISOString().split('T')[0];
          uniqueDates.add(dateStr);
        }
      });
      
      console.log(`[Background] User ${userId} has entries on ${uniqueDates.size} unique days (need 7 for lesson 4 completion)`);
      
      if (uniqueDates.size < 7) {
        console.log(`[Background] Not enough unique days (${uniqueDates.size}) for lesson 4 completion`);
        return;
      }
      
      console.log(`[Background] Creating lesson 4 completion record for user ${userId}`);
      const now = new Date();
      await firebaseAdmin.db.collection('userChallenges').add({
        userId: userId,
        lessonId: 4,
        completedAt: now.toISOString(),
        createdAt: now.toISOString()
      });
      
      console.log(`[Background] Successfully created lesson 4 completion record for user ${userId}`);
      
      await firebaseAdmin.db.collection('userSettings').doc(userId).set({
        lesson4Completed: true,
        lesson4CompletedAt: now.toISOString(),
        updatedAt: now.toISOString()
      }, { merge: true });
      
      console.log(`[Background] Added lesson4Completed flag to userSettings for user ${userId}`);
    } catch (entriesError) {
      console.error(`[Background] Error fetching entries for user ${userId}:`, entriesError);
    }
  } catch (error) {
    console.error(`[Background] Error creating lesson 4 completion for user ${userId}:`, error);
  }
}

// POST /api/lessons/background-check
export async function POST(request: NextRequest) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify the token and get the user
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedToken.uid;
    
    // Get the entry count from the request body
    const body = await request.json();
    const { entryCount } = body;
    
    if (typeof entryCount !== 'number') {
      return NextResponse.json({ error: 'Invalid entry count' }, { status: 400 });
    }

    // Process the lesson completion check in the background
    // We don't await this since we want it to run in the background
    checkAndCreateLesson4Completion(userId, entryCount)
      .catch(error => console.error('[Background] Unhandled error in lesson check:', error));
    
    // Return immediately
    return NextResponse.json({ status: 'processing' });
  } catch (error) {
    console.error('[Background] Error initiating background check:', error);
    return NextResponse.json({ error: 'Failed to initiate background check' }, { status: 500 });
  }
} 