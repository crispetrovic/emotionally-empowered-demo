import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { DocumentData, QueryDocumentSnapshot } from 'firebase-admin/firestore';

interface Completion {
  lessonId: string | number;
  completedAt: string;
  userId: string;
}

interface UserCompletion {
  userId: string;
  lesson4Completions: Completion[];
}

interface Entry {
  id: string;
  userId?: string;
  content?: string;
  timestamp?: number;
  date?: string;
  [key: string]: any;
}

export async function GET(request: NextRequest) {
  try {
    // Require Firebase ID token in Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    // Optionally, you can use decodedToken.uid for user-specific logic
    // Log debug message
    console.log('Debug API GET called');
    
    // Let's check for lesson 4 completions in the database
    const allCompletionsSnap = await firebaseAdmin.db.collection('userChallenges').get();
    const allCompletions: UserCompletion[] = [];
    
    allCompletionsSnap.forEach((doc: QueryDocumentSnapshot<DocumentData>) => {
      const data = doc.data();
      if (data.completions) {
        const lesson4Completions = data.completions.filter((c: any) => 
          c.lessonId === '4' || c.lessonId === 4
        );
        
        if (lesson4Completions.length > 0) {
          allCompletions.push({
            userId: doc.id,
            lesson4Completions
          });
        }
      }
    });
    
    // Get all entries for debugging
    const entriesSnapshot = await firebaseAdmin.db.collection('entries').limit(10).get();
    const sampleEntries: Entry[] = [];
    
    entriesSnapshot.forEach((doc: QueryDocumentSnapshot<DocumentData>) => {
      sampleEntries.push({
        id: doc.id,
        ...doc.data() as Omit<Entry, 'id'>
      });
    });
    
    return NextResponse.json({
      success: true,
      message: 'Debug info',
      lesson4Completions: allCompletions,
      sampleEntries,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in debug API:', error);
    return NextResponse.json({ 
      error: 'Debug API error',
      message: error instanceof Error ? error.message : String(error)
    }, { 
      status: 500 
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Require Firebase ID token in Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    // Optionally, you can use decodedToken.uid for user-specific logic
    // Parse the request body
    const body = await request.json();
    
    // Log debug message
    console.log('Debug API POST called:', body);
    
    // You can add additional authentication here if needed
    /*
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedToken.uid;
    */
    
    // Let's check for lesson 4 completions in the database
    const allCompletionsSnap = await firebaseAdmin.db.collection('userChallenges').get();
    const allCompletions: UserCompletion[] = [];
    
    allCompletionsSnap.forEach((doc: QueryDocumentSnapshot<DocumentData>) => {
      const data = doc.data();
      if (data.completions) {
        const lesson4Completions = data.completions.filter((c: any) => 
          c.lessonId === '4' || c.lessonId === 4
        );
        
        if (lesson4Completions.length > 0) {
          allCompletions.push({
            userId: doc.id,
            lesson4Completions
          });
        }
      }
    });
    
    // Get all entries for debugging
    const entriesSnapshot = await firebaseAdmin.db.collection('entries').limit(10).get();
    const sampleEntries: Entry[] = [];
    
    entriesSnapshot.forEach((doc: QueryDocumentSnapshot<DocumentData>) => {
      sampleEntries.push({
        id: doc.id,
        ...doc.data() as Omit<Entry, 'id'>
      });
    });
    
    return NextResponse.json({
      success: true,
      message: 'Debug info',
      lesson4Completions: allCompletions,
      sampleEntries,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error in debug API:', error);
    return NextResponse.json({ 
      error: 'Debug API error',
      message: error instanceof Error ? error.message : String(error)
    }, { 
      status: 500 
    });
  }
} 