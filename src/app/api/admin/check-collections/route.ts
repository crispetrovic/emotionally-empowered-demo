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
    
    // Verify the token
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    
    // Check if the user is an admin using custom claims
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    // List collections in Firestore
    const collections = await firebaseAdmin.listCollections();
    
    return NextResponse.json({ 
      collections,
      count: collections.length
    });
  } catch (error) {
    console.error('Error checking collections:', error);
    return NextResponse.json(
      { error: 'Failed to check collections' },
      { status: 500 }
    );
  }
} 