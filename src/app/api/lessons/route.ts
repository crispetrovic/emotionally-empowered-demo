import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { DocumentData, QueryDocumentSnapshot, CollectionReference } from 'firebase-admin/firestore';

interface Lesson {
  id: string;
  title: string;
  description: string;
  content: string;
  challenge?: string;
  showChallengeTimer?: boolean;
  createdAt?: string;
  updatedAt?: string;
  order?: number;
}

export const GET = async (request: NextRequest) => {
  console.log('[api/lessons] GET request received');
  
  try {
    // Get and verify the authorization token
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('[api/lessons] No authorization token provided');
      return NextResponse.json(
        { error: 'No authorization token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.split(' ')[1];
    
    try {
      const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
      console.log('[api/lessons] Fetching lessons for user:', decodedToken.uid);

      try {
        // Get all lessons from the database
        console.log('[api/lessons] Querying Firestore for lessons collection');
        
        // Check if collection exists first
        const collections = await firebaseAdmin.db.listCollections();
        const collectionExists = collections.some((col: CollectionReference) => col.id === 'lessons');
        
        console.log(`[api/lessons] Lessons collection exists: ${collectionExists}`);
        
        if (!collectionExists) {
          console.error('[api/lessons] Lessons collection does not exist in the database');
          return NextResponse.json(
            { error: 'Lessons collection not found in the database' },
            { status: 404 }
          );
        }
        
        const lessonsSnapshot = await firebaseAdmin.db.collection('lessons').get();
        
        console.log(`[api/lessons] Found ${lessonsSnapshot.size} lessons in database`);
        
        if (lessonsSnapshot.empty) {
          console.log('[api/lessons] No lessons found in database');
          return NextResponse.json({ lessons: [] });
        }
        
        // Map the lessons with their document IDs and also handle numeric IDs
        const lessons = lessonsSnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => {
          const data = doc.data();
          // Handle cases where 'id' might be stored in the document data or use doc.id
          const lessonId = data.id || doc.id;
          
          // Create a lesson object with consistent structure
          return {
            id: typeof lessonId === 'number' ? String(lessonId) : lessonId, // Ensure id is a string
            title: data.title || '',
            description: data.description || '',
            content: data.content || '',
            challenge: data.challenge,
            showChallengeTimer: data.showChallengeTimer,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt
          } as Lesson;
        });
        
        // Sort lessons by numeric id
        const sortedLessons = lessons.sort((a: Lesson, b: Lesson) => {
          const aId = parseInt(a.id);
          const bId = parseInt(b.id);
          
          // If both are valid numbers, sort numerically
          if (!isNaN(aId) && !isNaN(bId)) {
            return aId - bId;
          }
          
          // Fallback to string comparison
          return a.id.localeCompare(b.id);
        });
        
        console.log(`[api/lessons] Returning ${sortedLessons.length} lessons, sorted by ID`);
        
        return NextResponse.json({ lessons: sortedLessons });
      } catch (dbError: any) {
        console.error('[api/lessons] Database error:', dbError);
        console.error('[api/lessons] Stack:', dbError.stack);
        
        return NextResponse.json(
          { error: 'Failed to fetch lessons from database', details: dbError.message },
          { status: 500 }
        );
      }
    } catch (authError: any) {
      console.error('[api/lessons] Auth error:', authError);
      return NextResponse.json(
        { error: authError.message },
        { status: 401 }
      );
    }
  } catch (error: any) {
    console.error('[api/lessons] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

export const POST = async (request: NextRequest) => {
  try {
    // Get and verify the authorization token
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No authorization token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.split(' ')[1];
    
    try {
      const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
      console.log('Creating lesson for user:', decodedToken.uid);

      try {
        const body = await request.json();
        const { title, description, order, content, videoUrl } = body;

        if (!title || !description || !order || !content) {
          return NextResponse.json(
            { error: 'Missing required fields' },
            { status: 400 }
          );
        }

        // Check for duplicate order
        const existingLessonSnapshot = await firebaseAdmin.db
          .collection('lessons')
          .where('order', '==', order)
          .get();

        if (!existingLessonSnapshot.empty) {
          return NextResponse.json(
            { error: 'A lesson with this order already exists' },
            { status: 400 }
          );
        }

        // Create lesson
        const lessonRef = await firebaseAdmin.db.collection('lessons').add({
          title,
          description,
          order,
          content,
          videoUrl,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });

        const newLesson = {
          id: lessonRef.id,
          title,
          description,
          order,
          content,
          videoUrl,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        return NextResponse.json(newLesson);
      } catch (dbError: any) {
        console.error('Database error:', dbError);
        return NextResponse.json(
          { error: 'Failed to create lesson', details: dbError.message },
          { status: 500 }
        );
      }
    } catch (authError: any) {
      console.error('Auth error:', authError);
      return NextResponse.json(
        { error: authError.message },
        { status: 401 }
      );
    }
  } catch (error: any) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 