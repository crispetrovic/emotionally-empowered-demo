import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    
    // Get lesson ID from URL params
    const resolvedParams = await params;
    const lessonId = resolvedParams.id;
    if (!lessonId) {
      return NextResponse.json({ error: 'Lesson ID is required' }, { status: 400 });
    }
    
    console.log('Fetching lesson data from Firestore:', lessonId);
    
    // Try to get lesson from Firestore
    const lessonRef = firebaseAdmin.db.collection('lessons').doc(String(lessonId));
    const lessonDoc = await lessonRef.get();
    
    console.log('Firestore doc exists:', lessonDoc.exists);
    
    if (!lessonDoc.exists) {
      console.log('Lesson not found in Firestore:', lessonId);
      return NextResponse.json({ 
        error: 'Lesson not found'
      }, {
        status: 404
      });
    }
    
    const lessonData = lessonDoc.data();
    console.log('Raw lesson data from Firestore:', lessonData);
    
    const responseData = {
      id: parseInt(lessonId),
      ...lessonData
    };
    
    console.log('Final response data:', responseData);
    
    // Ensure we include the ID in the lesson data
    return NextResponse.json({ 
      success: true,
      lesson: responseData
    });
    
  } catch (error) {
    console.error('Error retrieving lesson:', error);
    return NextResponse.json({ 
      error: 'Failed to retrieve lesson' 
    }, { 
      status: 500 
    });
  }
} 