import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

// Comma-separated list of admin emails, set via the ADMIN_EMAILS environment variable.
// If it is not set, no one is authorized.
const adminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userEmail = decodedToken.email;

    if (!userEmail || !adminEmails.includes(userEmail.toLowerCase())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Reset user's subscription details in Firestore
    await firebaseAdmin.db.collection('users').doc(userId).update({
      subscriptionId: null,
      customerId: null,
      priceId: null,
      currentPeriodEnd: null,
      subscriptionStatus: 'free',
      subscriptionUpdatedAt: new Date().toISOString()
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error resetting subscription:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}