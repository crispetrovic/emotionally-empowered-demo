import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';

const { db } = firebaseAdmin;

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    let userId = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split('Bearer ')[1];
        const decodedToken = await getAuth().verifyIdToken(token);
        userId = decodedToken.uid;
      } catch (authError) {
        // Try to get user from session cookies if no auth header
      }
    }

    // If no auth header, try to get from session or body
    const body = await request.json();
    const { fcmToken } = body;

    if (!fcmToken) {
      return NextResponse.json(
        { success: false, error: 'FCM token required' },
        { status: 400 }
      );
    }

    // For now, let's use session-based auth or get from cookies
    const sessionCookie = request.cookies.get('session')?.value;
    
    if (sessionCookie) {
      try {
        const decodedClaims = await getAuth().verifySessionCookie(sessionCookie, true);
        userId = decodedClaims.uid;
      } catch (sessionError) {
        return NextResponse.json(
          { success: false, error: 'Invalid session' },
          { status: 401 }
        );
      }
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Update user's FCM token in database
    await db.collection('users').doc(userId).update({
      fcmToken: fcmToken,
      fcmTokenUpdatedAt: new Date(),
      updatedAt: new Date()
    });

    return NextResponse.json({
      success: true,
      message: 'FCM token updated successfully'
    });

  } catch (error) {
    console.error('Error updating FCM token:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 