import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

/**
 * Debug endpoint that provides detailed information about the Firestore database.
 * This helps diagnose issues with database connectivity and data.
 * Only available in development mode.
 */
export async function GET(request: NextRequest) {
  // Prevent access in production for security
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Debug endpoints disabled in production' }, { status: 403 });
  }

  try {
    // Require Firebase ID token in Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    let userId = 'unauthenticated';
    try {
      const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
      userId = decodedToken.uid;
    } catch (authError) {
      return NextResponse.json({ error: 'Invalid authentication token' }, { status: 401 });
    }
    
    // Fetch all collections 
    const collections = await firebaseAdmin.db.listCollections();
    const collectionNames = collections.map((col: FirebaseFirestore.CollectionReference) => col.id);
    
    const collectionStats = [];
    
    // Get document count for each collection
    for (const collectionName of collectionNames) {
      try {
        const snapshot = await firebaseAdmin.db.collection(collectionName).limit(1000).get();
        collectionStats.push({
          name: collectionName,
          documentCount: snapshot.size,
          limitReached: snapshot.size === 1000
        });
      } catch (error: any) {
        collectionStats.push({
          name: collectionName,
          error: 'Failed to fetch document count'
        });
      }
    }
    
    // Specific check for lessons collection
    let lessonsDiagnostics = {};
    if (collectionNames.includes('lessons')) {
      try {
        const lessonsSnapshot = await firebaseAdmin.db.collection('lessons').get();
        
        // Sample first lesson if available
        let sampleLesson = null;
        if (!lessonsSnapshot.empty) {
          const doc = lessonsSnapshot.docs[0];
          sampleLesson = {
            id: doc.id,
            fields: Object.keys(doc.data()),
            data: doc.data()
          };
        }
        
        lessonsDiagnostics = {
          count: lessonsSnapshot.size,
          empty: lessonsSnapshot.empty,
          sampleLesson
        };
      } catch (error: any) {
        lessonsDiagnostics = {
          error: 'Failed to fetch lessons diagnostics',
          message: error.message
        };
      }
    } else {
      lessonsDiagnostics = {
        exists: false,
        message: 'Lessons collection does not exist in the database'
      };
    }
    
    return NextResponse.json({
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      userId,
      database: {
        collections: collectionNames,
        collectionStats,
        lessonsDiagnostics
      }
    });
  } catch (error: any) {
    console.error('Database diagnostics error:', error);
    return NextResponse.json({
      error: 'Failed to fetch database diagnostics',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
} 