import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function GET(request: NextRequest) {
  try {
    // Require Firebase ID token in Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    try {
      await firebaseAdmin.auth.verifyIdToken(token);
    } catch (authError) {
      return NextResponse.json({ error: 'Invalid authentication token' }, { status: 401 });
    }

    const userId = 'DhW6KcKNo6glIN9CDYoT5dAvolJ2';
    
    console.log('Testing completion check from users collection only for:', userId);
    
    // Only check the users collection
    const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
    
    const completedLessons: any[] = [];
    const now = new Date().toISOString();

    // Check user document for completion flags
    if (userDoc.exists) {
      const userData = userDoc.data() || {};
      
      // Log all lesson-related fields for debugging
      const lessonFields = Object.keys(userData).filter(key => 
        key.startsWith('lesson') || 
        key === 'lastLessonCompleted' || 
        key === 'lastLessonCompletedAt'
      );
      console.log('Found lesson-related fields:', lessonFields);
      console.log('Lesson field values:', lessonFields.reduce((acc, key) => ({
        ...acc,
        [key]: userData[key]
      }), {}));

      // Check each lesson's completion status
      for (let i = 1; i <= 5; i++) {
        if (userData[`lesson${i}Completed`]) {
          completedLessons.push({
            lessonId: i,
            completedAt: userData[`lesson${i}CompletedAt`] || now,
            source: 'users'
          });
        }
      }
    }

    // Also fetch from other collections for comparison
    const [userSettingsDoc, userChallengesDoc] = await Promise.all([
      firebaseAdmin.db.collection('userSettings').doc(userId).get(),
      firebaseAdmin.db.collection('userChallenges').doc(userId).get()
    ]);

    // Check userSettings (for comparison only)
    const settingsCompletions: any[] = [];
    if (userSettingsDoc.exists) {
      const userSettings = userSettingsDoc.data() || {};
      for (let i = 1; i <= 5; i++) {
        if (userSettings[`lesson${i}Completed`]) {
          settingsCompletions.push({
            lessonId: i,
            completedAt: userSettings[`lesson${i}CompletedAt`] || now,
            source: 'userSettings'
          });
        }
      }
    }

    // Check userChallenges (for comparison only)
    const challengeCompletions: any[] = [];
    if (userChallengesDoc.exists) {
      const challengeData = userChallengesDoc.data() || {};
      const completions = challengeData.completions || [];
      const latestCompletions = challengeData.latestCompletions || {};

      // Add completions from the completions array
      completions.forEach((completion: any) => {
        challengeCompletions.push({
          ...completion,
          source: 'userChallenges.completions'
        });
      });

      // Add completions from latestCompletions
      Object.values(latestCompletions).forEach((completion: any) => {
        challengeCompletions.push({
          ...completion,
          source: 'userChallenges.latestCompletions'
        });
      });
    }
    
    return NextResponse.json({ 
      success: true,
      // What we would use if only using users collection
      completedLessons,
      // Data from other collections for comparison
      comparison: {
        settingsCompletions,
        challengeCompletions
      },
      // Document existence checks
      docStatus: {
        userDocExists: userDoc.exists,
        userSettingsExists: userSettingsDoc.exists,
        userChallengesExists: userChallengesDoc.exists
      }
    });
    
  } catch (error) {
    console.error('Error in test-completion endpoint:', error);
    return NextResponse.json({ 
      error: 'Failed to test completion status',
      message: error instanceof Error ? error.message : String(error)
    }, { 
      status: 500 
    });
  }
} 