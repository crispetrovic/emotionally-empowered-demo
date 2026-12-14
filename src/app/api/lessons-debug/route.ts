import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { QueryDocumentSnapshot } from 'firebase-admin/firestore';

/**
 * Debug endpoint that returns information about the lessons collection
 * Only available in development mode for security
 */
export async function GET(request: NextRequest) {
  // Prevent access in production
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Debug endpoints disabled in production' }, { status: 403 });
  }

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
    // Get all lessons
    const lessonsSnapshot = await firebaseAdmin.db.collection('lessons')
      .orderBy('order', 'asc')
      .get();

    // Count documents and extract data
    const lessonCount = lessonsSnapshot.size;
    const lessons = lessonsSnapshot.docs.map((doc: QueryDocumentSnapshot) => ({
      id: doc.id,
      ...doc.data()
    }));

    // Also fetch collections metadata
    const collections = await firebaseAdmin.db.listCollections();
    const collectionNames = collections.map((col: FirebaseFirestore.CollectionReference) => col.id);

    // Check if lessons collection exists and its size
    return NextResponse.json({
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
      diagnostics: {
        collectionsInDatabase: collectionNames,
        lessonsCollectionExists: collectionNames.includes('lessons'),
        lessonCount,
      },
      lessons,
    });
  } catch (error: any) {
    console.error('Debug endpoint error:', error);
    return NextResponse.json({
      error: 'Failed to fetch lessons debug data',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
} 