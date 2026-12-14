import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

// [2024-06-09] Updated to use direct instance pattern per .cursorrules and .vercelbuild428
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    
    // Check if user is an admin using custom claim
    if (decodedToken.isAdmin !== true) {
      console.log('Unauthorized access attempt to update lesson content:', decodedToken.email);
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Get lesson data from request body
    const lessonData = await request.json();
    
    if (!lessonData || !lessonData.id) {
      return NextResponse.json({ error: 'Invalid lesson data' }, { status: 400 });
    }

    // Update lesson in Firestore
    const lessonRef = firebaseAdmin.db.collection('lessons').doc(String(lessonData.id));
    
    // Remove id from data before saving (since it's in the doc ID)
    const { id, ...dataToSave } = lessonData;
    
    await lessonRef.update({
      ...dataToSave,
      updatedAt: new Date().toISOString(),
      updatedBy: decodedToken.email
    });

    return NextResponse.json({ 
      success: true,
      message: 'Lesson updated successfully'
    });
    
  } catch (error) {
    console.error('Error updating lesson:', error);
    return NextResponse.json({ 
      error: 'Failed to update lesson' 
    }, { 
      status: 500 
    });
  }
} 