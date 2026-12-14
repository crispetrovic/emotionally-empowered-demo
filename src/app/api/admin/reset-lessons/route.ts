export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function POST(request: NextRequest) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await firebaseAdmin.verifyAuthToken(token);
    const userId = decodedToken.uid;

    console.log('Resetting lessons 4 and 5 for user:', userId);
    
    // Get the user's challenge completions
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const userChallengesDoc = await userChallengesRef.get();
    
    if (!userChallengesDoc.exists) {
      return NextResponse.json({ message: 'No user challenges found to reset' });
    }
    
    const userData = userChallengesDoc.data() || {};
    
    if (!userData.completions || !Array.isArray(userData.completions)) {
      return NextResponse.json({ message: 'No completions found to reset' });
    }
    
    // Filter out lesson 4 and 5 completions
    const updatedCompletions = userData.completions.filter((completion: any) => {
      const lessonId = String(completion.lessonId);
      return lessonId !== '4' && lessonId !== '5';
    });
    
    // Update the document with filtered completions
    await userChallengesRef.update({ 
      completions: updatedCompletions,
      updatedAt: new Date().toISOString()
    });
    
    // Also reset any lesson5Unlocked flag in the user document
    const userRef = firebaseAdmin.db.collection('users').doc(userId);
    await userRef.update({
      lesson5Unlocked: false,
      lesson5UnlockedAt: null
    });
    
    return NextResponse.json({ 
      success: true,
      message: 'Lessons 4 and 5 have been reset',
      removedCount: userData.completions.length - updatedCompletions.length
    });
  } catch (error) {
    console.error('Error resetting lessons:', error);
    return NextResponse.json({ error: 'Failed to reset lessons' }, { status: 500 });
  }
} 