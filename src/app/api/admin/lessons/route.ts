export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

// [2024-06-09] Updated to use direct instance pattern per .cursorrules and .vercelbuild428
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    
    // Get lessons from Firestore
    const lessonsRef = firebaseAdmin.db.collection('lessons');
    const lessonsSnapshot = await lessonsRef.get();
    
    const lessons = lessonsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return NextResponse.json({ lessons });
  } catch (error) {
    console.error('Error getting lessons:', error);
    return NextResponse.json({ error: 'Failed to get lessons' }, { status: 500 });
  }
} 