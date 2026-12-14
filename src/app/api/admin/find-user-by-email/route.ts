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
    
    // Check if the user is an admin using isAdmin claim
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    // Get the email from query params
    const email = request.nextUrl.searchParams.get('email');
    if (!email) {
      return NextResponse.json({ error: 'Email parameter is required' }, { status: 400 });
    }
    
    try {
      // Find the user by email
      const userRecord = await firebaseAdmin.auth.getUserByEmail(email);
      
      // Get the user's Firestore data
      const userDoc = await firebaseAdmin.db.collection('users').doc(userRecord.uid).get();
      const userData = userDoc.exists ? userDoc.data() : null;
      
      // Return the result
      return NextResponse.json({
        success: true,
        user: {
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName,
          firestoreData: userData
        }
      });
    } catch (error) {
      console.log('User not found:', error);
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error finding user:', error);
    return NextResponse.json(
      { error: 'Failed to find user' },
      { status: 500 }
    );
  }
} 