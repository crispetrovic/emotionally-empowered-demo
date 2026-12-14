import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

// [2024-06-09] Updated to use direct instance pattern per .cursorrules and .vercelbuild428
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    
    // Check if user is an admin using the isAdmin claim
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Update lesson 1 to have showChallengeTimer = true
    const lessonRef = firebaseAdmin.db.collection('lessons').doc('1');
    await lessonRef.update({
      showChallengeTimer: true,
      updatedAt: new Date(),
      updatedBy: decodedToken.email
    });

    return NextResponse.json({ 
      success: true,
      message: 'Successfully updated lesson 1 timer settings'
    });
    
  } catch (error) {
    console.error('Error updating lesson timer:', error);
    return NextResponse.json(
      { error: 'Failed to update lesson timer' },
      { status: 500 }
    );
  }
} 