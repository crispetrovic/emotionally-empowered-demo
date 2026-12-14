import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

// POST /api/challenge/complete
export async function POST(request: Request) {
  try {
    // Get the authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify the token and get the user
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedToken.uid;
    console.log('Recording challenge completion for user:', userId);

    // Parse request body
    const body = await request.json();
    const { lessonId, completionType = 'timer', entryDate } = body;
    
    if (!lessonId) {
      return NextResponse.json({ error: 'Missing required field: lessonId' }, { status: 400 });
    }

    console.log(`Recording completion for lesson ${lessonId} with type ${completionType}`);

    // Create timestamp for completion
    const completedAt = new Date().toISOString();
    
    // Prepare completion record
    const completionRecord: any = {
      lessonId: Number(lessonId),
      completedAt,
      completionType
    };

    // For lessons 4 and 5, include entry dates
    if ((lessonId === 4 || lessonId === 5) && entryDate) {
      completionRecord.entryDates = [entryDate];
      // Only set completedAt if we already have 7 entries
      if (completionRecord.entryDates.length < 7) {
        completionRecord.completedAt = null;
      }
    }

    // Get existing user challenges doc if it exists
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const userChallengesDoc = await userChallengesRef.get();
    
    if (userChallengesDoc.exists) {
      // Document exists, update it
      const userData = userChallengesDoc.data() || {};
      
      // Check if we're storing the full history or just the latest completion
      let completions = userData.completions || [];
      
      // For lessons 4 and 5, we need to update the existing completion if it exists
      if (lessonId === 4 || lessonId === 5) {
        const existingCompletion = completions.find((c: any) => c.lessonId === Number(lessonId));
        if (existingCompletion) {
          // Update the existing completion
          if (!existingCompletion.entryDates) {
            existingCompletion.entryDates = [];
          }
          if (!existingCompletion.entryDates.includes(entryDate)) {
            existingCompletion.entryDates.push(entryDate);
            // Only set completedAt if we have 7 entries
            if (existingCompletion.entryDates.length >= 7) {
              existingCompletion.completedAt = completedAt;
            }
          }
        } else {
          // Add new completion
          completions.push(completionRecord);
        }
      } else {
        // For other lessons, just add the new completion
        completions.push(completionRecord);
      }
      
      // Update the document
      await userChallengesRef.update({
        completions,
        // Store the latest completion by lesson ID for easy access
        latestCompletions: {
          ...(userData.latestCompletions || {}),
          [lessonId]: completionRecord
        },
        updatedAt: completedAt
      });
      
      console.log(`Updated completion record for lesson ${lessonId}, now has ${completions.length} completions`);
    } else {
      // Document doesn't exist, create it
      await userChallengesRef.set({
        completions: [completionRecord],
        latestCompletions: {
          [lessonId]: completionRecord
        },
        createdAt: completedAt,
        updatedAt: completedAt
      });
      
      console.log(`Created new completion record for lesson ${lessonId}`);
    }

    // Also update the user document to track activity
    try {
      const userRef = firebaseAdmin.db.collection('users').doc(userId);
      const userDoc = await userRef.get();
      
      if (userDoc.exists) {
        await userRef.update({
          lastLessonCompleted: Number(lessonId),
          lastLessonCompletedAt: completedAt,
          updatedAt: completedAt,
          // Increment the total challenge completions count
          totalChallengesCompleted: (userDoc.data()?.totalChallengesCompleted || 0) + 1
        });
        console.log(`Updated user record with latest lesson completion`);
      } else {
        console.log(`User document doesn't exist - cannot update stats`);
      }
    } catch (userUpdateError) {
      console.error('Failed to update user record, but challenge was still recorded:', userUpdateError);
      // Don't fail the whole operation if this part fails
    }

    return NextResponse.json({ 
      success: true,
      message: 'Challenge completion recorded successfully',
      completionRecord
    });
  } catch (error) {
    console.error('Failed to record challenge completion:', error);
    return NextResponse.json(
      { error: 'Failed to record challenge completion' },
      { status: 500 }
    );
  }
} 