import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Try to get the session cookie first
    const sessionCookie = request.cookies.get('__session')?.value;
    let userId: string | null = null;

    if (sessionCookie) {
      // If session cookie exists, verify it
      const decodedClaim = await firebaseAdmin.auth.verifySessionCookie(sessionCookie);
      userId = decodedClaim.uid;
    } else {
      // Fallback: check for Authorization header (Bearer token)
      const authHeader = request.headers.get('authorization');
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
      const token = authHeader.split('Bearer ')[1];
      const decodedToken = await firebaseAdmin.verifyAuthToken(token);
      userId = decodedToken.uid;
    }

    if (!userId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { isFavorite } = await request.json();
    // Update the entry in Firestore
    const resolvedParams = await params;
    const entryRef = firebaseAdmin.db.doc(`users/${userId}/entries/${resolvedParams.id}`);
    await entryRef.update({ isFavorite });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating favorite status:', error);
    return NextResponse.json(
      { error: 'Failed to update favorite status' },
      { status: 500 }
    );
  }
} 