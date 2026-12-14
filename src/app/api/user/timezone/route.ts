import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function GET(request: NextRequest) {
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

    // Get user's timezone from Firestore
    const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const timezone = userData?.timezone;

    return NextResponse.json({ timezone });
  } catch (error) {
    console.error('Error fetching user timezone:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user timezone' },
      { status: 500 }
    );
  }
} 