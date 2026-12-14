import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function POST(request: NextRequest) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token) as { isAdmin?: boolean; uid: string; email?: string };
    const adminEmail = decodedToken.email;
    
    // Check if the user is an admin using the isAdmin claim
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    // Get the request body
    const body = await request.json();
    const { userId } = body;
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }
    
    console.log(`Admin ${adminEmail} forcing lesson 4 completion for: ${userId}`);
    
    // Add completion for Lesson 4
    const now = new Date().toISOString();
    
    // First check if there's a unified document for this user
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const docSnap = await userChallengesRef.get();
    
    // If the document doesn't exist, return 404
    if (!docSnap.exists) {
      return NextResponse.json({ error: 'User challenges not found' }, { status: 404 });
    }
    
    // If the document exists but data is undefined, return 404
    const userData = docSnap.data();
    if (!userData) {
      return NextResponse.json({ error: 'User challenges data is empty' }, { status: 404 });
    }
    
    // Otherwise, update it
    const completions = userData.completions || [];
    
    // Check if lesson 4 is already completed
    const lesson4Index = completions.findIndex((c: any) => c.lessonId === '4');
    
    if (lesson4Index >= 0) {
      console.log('Lesson 4 already completed - updating timestamp');
      completions[lesson4Index].completedAt = now;
    } else {
      console.log('Adding new completion for lesson 4');
      completions.push({
        lessonId: '4',
        completedAt: now
      });
    }
    
    await userChallengesRef.update({ completions });
    console.log('Updated userChallenges document with lesson 4 completion');
    
    return NextResponse.json({ 
      success: true,
      message: 'Lesson 4 completion added successfully'
    });
  } catch (error) {
    console.error('Error forcing lesson 4 completion:', error);
    return NextResponse.json(
      { error: 'Failed to force lesson 4 completion' },
      { status: 500 }
    );
  }
} 