import { NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { cookies } from 'next/headers';
import { QueryDocumentSnapshot } from 'firebase-admin/firestore';

export async function GET(request: Request) {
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

  try {
    // Fetch all vibes
    const vibesSnapshot = await firebaseAdmin.db.collection('vibes').get();
    
    // Convert to array of objects
    const vibes = vibesSnapshot.docs.map((doc: QueryDocumentSnapshot) => ({
      id: doc.id,
      message: doc.data().message
    }));

    // Shuffle the vibes
    const shuffledVibes = [...vibes].sort(() => Math.random() - 0.5);
    
    return NextResponse.json({ vibes: shuffledVibes });
  } catch (error) {
    console.error('Error fetching vibes:', error);
    return NextResponse.json(
      { error: 'Failed to fetch vibes' },
      { status: 500 }
    );
  }
} 