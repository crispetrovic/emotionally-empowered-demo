export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

// [2024-06-09] Updated to use direct instance pattern per .cursorrules and .vercelbuild428
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedToken.uid;
    
    // Get entries for lesson 4 tracking
    const entriesRef = firebaseAdmin.db.collection('entries').where('userId', '==', userId);
    const entriesSnapshot = await entriesRef.get();
    
    // Process entries to get unique dates
    const uniqueDates = new Set();
    entriesSnapshot.forEach((doc) => {
      const entry = doc.data();
      if (entry.date || entry.timestamp) {
        // Use either date or timestamp, preferring date if available
        const dateStr = entry.date ? entry.date.split('T')[0] : new Date(entry.timestamp).toISOString().split('T')[0];
        uniqueDates.add(dateStr);
      }
    });
    
    console.log(`Found ${uniqueDates.size} unique days with entries for lesson 4`);
    
    // Check if we have enough entries
    if (uniqueDates.size < 7) {
      return NextResponse.json({
        success: false,
        message: 'Not enough unique entry dates for lesson 4 completion',
        uniqueEntryDatesCount: uniqueDates.size
      });
    }
    
    // Find the most recent entry date to use as completion date
    let latestDate = '';
    entriesSnapshot.forEach((doc) => {
      const entry = doc.data();
      const entryDate = entry.date || (entry.timestamp ? new Date(entry.timestamp).toISOString() : '');
      if (entryDate && (!latestDate || entryDate > latestDate)) {
        latestDate = entryDate;
      }
    });
    
    if (!latestDate) {
      return NextResponse.json({
        success: false,
        message: 'Could not determine latest entry date'
      });
    }
    
    // Get user's challenge completions
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const docSnap = await userChallengesRef.get();
    
    // Create the completion record
    const lesson4Completion = {
      lessonId: '4',
      completedAt: latestDate,
      userId: userId
    };
    
    // Check if there's already a lesson 4 completion
    let existingCompletions = [];
    let hasLesson4Completion = false;
    
    if (docSnap.exists) {
      const userData = docSnap.data();
      existingCompletions = userData?.completions || [];
      hasLesson4Completion = existingCompletions.some(
        (c: any) => c.lessonId === '4' || c.lessonId === 4
      );
    }
    
    // If there's no lesson 4 completion already, add it
    if (!hasLesson4Completion) {
      const updatedCompletions = [...existingCompletions, lesson4Completion];
      
      await userChallengesRef.set({
        completions: updatedCompletions,
        latestCompletions: {
          ...(docSnap.exists ? (docSnap.data()?.latestCompletions || {}) : {}),
          '4': lesson4Completion
        },
        updatedAt: new Date().toISOString()
      }, { merge: true });
      
      console.log('Added lesson 4 completion:', lesson4Completion);
      
      return NextResponse.json({
        success: true,
        message: 'Lesson 4 completion added successfully',
        completion: lesson4Completion
      });
    } else {
      console.log('Lesson 4 completion already exists');
      
      return NextResponse.json({
        success: false,
        message: 'Lesson 4 completion already exists',
        existingCompletions: existingCompletions.filter((c: any) => 
          c.lessonId === '4' || c.lessonId === 4
        )
      });
    }
    
  } catch (error) {
    console.error('Error fixing lesson 4 completion:', error);
    return NextResponse.json({ 
      error: 'Failed to fix lesson 4 completion',
      message: error instanceof Error ? error.message : String(error)
    }, { 
      status: 500 
    });
  }
} 