export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify the token and get the user
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    
    // Check if the user is an admin using custom claims
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    // Get all lessons from Firestore
    const lessonsSnapshot = await firebaseAdmin.db.collection('lessons').get();
    const lessons = lessonsSnapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data()
    }));

    return NextResponse.json({ 
      success: true,
      lessons,
      totalLessons: lessons.length
    });
    
  } catch (error) {
    console.error('Error checking lessons:', error);
    return NextResponse.json({ 
      error: 'Failed to check lessons' 
    }, { 
      status: 500 
    });
  }
} 