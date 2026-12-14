export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { DocumentData, QueryDocumentSnapshot } from 'firebase-admin/firestore';

interface Completion {
  lessonId: string | number;
  completedAt: string;
  userId: string;
}

// Utility function to format timestamp
function formatTimestamp(timestamp: any): string {
  if (!timestamp) return 'N/A';
  
  try {
    const date = timestamp._seconds ? new Date(timestamp._seconds * 1000) : new Date(timestamp);
    return date.toISOString();
  } catch (error) {
    return String(timestamp);
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token) as { isAdmin?: boolean; uid: string; email?: string };
    
    // Check if the user is an admin using the isAdmin claim
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    // Get the email param from the URL
    const userEmail = request.nextUrl.searchParams.get('email');
    if (!userEmail) {
      return NextResponse.json({ error: 'Email parameter is required' }, { status: 400 });
    }
    
    // Get the user by email
    const userRecord = await firebaseAdmin.auth.getUserByEmail(userEmail);
    const userId = userRecord.uid;
    
    // Get information about the user's lesson status
    const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
    const userData = userDoc.exists ? userDoc.data() : null;
    
    // Get the user's lesson completions
    const lessonsRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const lessonsDoc = await lessonsRef.get();
    const completions = lessonsDoc.exists ? lessonsDoc.data()?.completions || [] : [];
    
    // Check if lesson 4 is completed
    const lesson4Completion = completions.find((c: any) => c.lessonId === '4');
    
    // Get information about the user's entries
    const entriesRef = firebaseAdmin.db.collection('entries').where('userId', '==', userId);
    const entriesSnapshot = await entriesRef.get();
    
    // Process entries to get unique dates
    const uniqueDates = new Set();
    entriesSnapshot.forEach((doc: any) => {
      const entry = doc.data();
      if (entry.date || entry.timestamp) {
        // Use either date or timestamp, preferring date if available
        const dateStr = entry.date ? entry.date.split('T')[0] : new Date(entry.timestamp).toISOString().split('T')[0];
        uniqueDates.add(dateStr);
      }
    });
    
    return NextResponse.json({
      user: {
        uid: userId,
        email: userEmail,
        displayName: userRecord.displayName,
        createdAt: formatTimestamp(userRecord.metadata.creationTime)
      },
      lesson4Completed: !!lesson4Completion,
      lesson4CompletedAt: lesson4Completion ? formatTimestamp(lesson4Completion.completedAt) : null,
      uniqueEntryDatesCount: uniqueDates.size,
      uniqueDates: Array.from(uniqueDates),
      completions: completions.map((c: any) => ({
        ...c,
        completedAt: formatTimestamp(c.completedAt)
      }))
    });
  } catch (error: any) {
    console.error('Error checking lesson 5 status:', error);
    return NextResponse.json(
      { error: 'Failed to check lesson 5 status', message: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token) as { isAdmin?: boolean; uid: string; email?: string };
    const userId = decodedToken.uid;
    
    console.log('🔍 [check-lesson5-status] Checking status for user:', userId);
    
    // [2024-05-02] First check the unified document format
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const docSnap = await userChallengesRef.get();
    
    if (docSnap.exists) {
      console.log('✅ [check-lesson5-status] Found unified user challenges document');
      const userData = docSnap.data() || {};
      
      // Check unified format
      if (userData.completions && Array.isArray(userData.completions)) {
        const lesson4Completion = userData.completions.find((c: any) => 
          String(c.lessonId) === '4'
        );
        const lesson5Completion = userData.completions.find((c: any) => 
          String(c.lessonId) === '5'
        );
        
        // Lesson 5 needs fixing if lesson 4 is completed but lesson 5 isn't
        const needsFixing = !!lesson4Completion && !lesson5Completion;
        console.log('📊 [check-lesson5-status] Unified format - needs fixing:', needsFixing);
        return NextResponse.json({ needsFixing });
      }
      
      // If we get here, the unified document exists but doesn't have completions array
      console.log('⚠️ [check-lesson5-status] Unified document exists but no completions array');
    }
    
    // Fall back to legacy format - check individual completion records
    console.log('🔍 [check-lesson5-status] Checking legacy format completions');
    
    // Get user's legacy challenge completions
    const completionsSnapshot = await firebaseAdmin.db
      .collection('userChallenges')
      .where('userId', '==', userId)
      .where('type', '==', 'lesson')
      .get();
    
    if (completionsSnapshot.empty) {
      console.log('⚠️ [check-lesson5-status] No completions found in legacy format');
      return NextResponse.json({ needsFixing: false });
    }
    
    // Extract completions from documents and convert to required format
    const legacyCompletions = completionsSnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => {
      const data = doc.data();
      return {
        lessonId: data.lessonId,
        completedAt: data.completedAt,
        userId: data.userId
      } as Completion;
    });
    
    // Check if lesson 4 is completed but lesson 5 is locked
    const lesson4Completion = legacyCompletions.find((c: Completion) => String(c.lessonId) === '4');
    const lesson5Completion = legacyCompletions.find((c: Completion) => String(c.lessonId) === '5');
    
    // Lesson 5 needs fixing if lesson 4 is completed but lesson 5 isn't
    const needsFixing = !!lesson4Completion && !lesson5Completion;
    console.log('📊 [check-lesson5-status] Legacy format - needs fixing:', needsFixing);
    
    return NextResponse.json({ needsFixing });
    
  } catch (error) {
    console.error('❌ [check-lesson5-status] Error checking lesson 5 status:', error);
    return NextResponse.json({ error: 'Failed to check lesson 5 status' }, { status: 500 });
  }
} 