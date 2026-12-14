import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { Auth } from 'firebase-admin/auth';
import { Firestore } from 'firebase-admin/firestore';

export async function POST(request: NextRequest) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify the token and get the user
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedToken.uid;
    
    // Check if the user is an admin using custom claims
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    console.log(`Admin ${decodedToken.email} is resetting entries for user ${userId}`);

    // Delete all entries for this user
    const entriesRef = firebaseAdmin.db.collection(`users/${userId}/entries`);
    const entriesSnapshot = await entriesRef.get();
    
    // Count how many entries we're deleting
    const entryCount = entriesSnapshot.size;
    console.log(`Found ${entryCount} entries to delete`);
    
    // Delete each entry
    const batch = firebaseAdmin.db.batch();
    entriesSnapshot.docs.forEach((doc: any) => {
      batch.delete(doc.ref);
    });
    
    // Reset the user's entry count
    const userRef = firebaseAdmin.db.collection('users').doc(userId);
    batch.update(userRef, { 
      entryCount: 0,
      updatedAt: new Date().toISOString()
    });
    
    // Commit all the changes
    await batch.commit();
    
    return NextResponse.json({ 
      success: true,
      message: `Successfully reset all entries (${entryCount} deleted)`,
      deletedEntries: entryCount
    });
  } catch (error) {
    console.error('Error resetting entries:', error);
    return NextResponse.json(
      { error: 'Failed to reset entries' },
      { status: 500 }
    );
  }
} 