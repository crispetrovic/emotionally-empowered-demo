import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { DocumentData } from 'firebase-admin/firestore';


interface Completion {
  lessonId: string;
  completedAt: string;
}

// [2024-05-02] Updated interface to match unified lesson completion plan
interface UnifiedCompletion {
  lessonId: string;
  completedAt: string;
  completionType: 'standard' | 'entry_based';
  entryDates?: string[];
}

export async function POST(request: NextRequest) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token) as { isAdmin?: boolean; uid: string; email?: string };
    
    // Check if the user is an admin using custom claims
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    // Get the request body
    const body = await request.json();
    const { userId } = body;
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }
    
    console.log(`Admin ${decodedToken.email} forcing lesson 5 unlock for: ${userId}`);
    
    // First check if there's a unified document for this user
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const docSnap = await userChallengesRef.get();
    
    // Check if the document exists at all
    if (!docSnap.exists) {
      // Try to find legacy challenge completions
      const legacyCompletions = await firebaseAdmin.db.collection('userChallenges')
        .where('userId', '==', userId)
        .where('type', '==', 'lesson')
        .get();
      
      if (legacyCompletions.empty) {
        return NextResponse.json({ error: 'No lesson completions found' }, { status: 404 });
      }
    }
    
    // Get the user's completions
    const userData = docSnap.exists ? docSnap.data() || {} : {};
    const completions = userData.completions || [];
    
    // Check if lesson 4 is completed - required for lesson 5
    const lesson4Completed = completions.some((c: DocumentData) => String(c.lessonId) === '4');
    
    if (!lesson4Completed) {
      return NextResponse.json({ error: 'Lesson 4 must be completed first' }, { status: 400 });
    }
    
    // Add or update lesson 5 completion
    const now = new Date().toISOString();
    const lesson5Index = completions.findIndex((c: DocumentData) => String(c.lessonId) === '5');
    
    if (lesson5Index >= 0) {
      // Update existing lesson 5 completion
      console.log('Updating existing lesson 5 completion');
      completions[lesson5Index].completedAt = now;
    } else {
      // Add new lesson 5 completion
      console.log('Adding new lesson 5 completion');
      completions.push({
        lessonId: '5',
        completedAt: now
      });
    }
    
    // Update the document with the modified completions
    await userChallengesRef.update({ completions });
    console.log('Updated userChallenges document with lesson 5 completion');
    
    // Now update user document to unlock lesson 5
    const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
    const userDocData = userDoc.exists ? userDoc.data() || {} : {};
    
    // Update user document to unlock lesson 5
    console.log('Updating user document to unlock lesson 5');
    await firebaseAdmin.db.collection('users').doc(userId).set({
      ...userDocData,
      lesson5Unlocked: true,
      lesson5UnlockedAt: now
    }, { merge: true });
    
    return NextResponse.json({ 
      success: true,
      message: 'Lesson 5 has been unlocked!'
    });
  } catch (error: any) {
    console.error('Error forcing unlock for lesson 5:', error);
    return NextResponse.json(
      { error: 'Failed to force unlock lesson 5' },
      { status: 500 }
    );
  }
} 