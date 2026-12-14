import { NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

const EMOTIONS_COLLECTION = 'emotions';

const defaultEmotions = [
  {
    name: 'GRATEFUL',
    displayName: 'Grateful',
    color: '#9d8ec7',
    description: 'Feeling thankful and appreciative',
    order: 1
  },
  {
    name: 'HAPPY',
    displayName: 'Happy',
    color: '#eab308',
    description: 'Feeling joyful and content',
    order: 2
  },
  {
    name: 'CALM',
    displayName: 'Calm',
    color: '#2196F3',
    description: 'Feeling peaceful and relaxed',
    order: 3
  },
  {
    name: 'ANXIOUS',
    displayName: 'Anxious',
    color: '#D97706',
    description: 'Feeling worried or uneasy',
    order: 4
  },
  {
    name: 'SAD',
    displayName: 'Sad',
    color: '#6B7280',
    description: 'Feeling down or unhappy',
    order: 5
  },
  {
    name: 'ANGRY',
    displayName: 'Angry',
    color: '#800020',
    description: 'Feeling frustrated or mad',
    order: 6
  },
  {
    name: 'EXCITED',
    displayName: 'Excited',
    color: '#228B22',
    description: 'Feeling enthusiastic and eager',
    order: 7
  },
  {
    name: 'PROUD',
    displayName: 'Proud',
    color: '#6B46C1',
    description: 'Feeling accomplished and satisfied',
    order: 8
  },
  {
    name: 'AFRAID',
    displayName: 'Afraid',
    color: '#1e3a8a',
    description: 'Feeling scared or fearful',
    order: 9
  },
  {
    name: 'EMBARRASSED',
    displayName: 'Embarrassed',
    color: '#CD5C5C',
    description: 'Feeling self-conscious or uncomfortable',
    order: 10
  },
  {
    name: 'LONELY',
    displayName: 'Lonely',
    color: '#5B7EB0',
    description: 'Feeling isolated or alone',
    order: 11
  },
  {
    name: 'NEUTRAL',
    displayName: 'Neutral',
    color: '#9CA3AF',
    description: 'Feeling neither positive nor negative',
    order: 12
  }
];

export async function GET() {
  try {
    console.log('API route: Starting emotions initialization...');

    // Check if collection exists and has documents
    const emotionsRef = firebaseAdmin.db.collection(EMOTIONS_COLLECTION);
    const existingEmotions = await emotionsRef.get();
    
    if (!existingEmotions.empty) {
      console.log('Emotions collection already exists with data. Skipping initialization.');
      return NextResponse.json({ message: 'Emotions collection already exists' });
    }

    console.log('Adding emotions to Firestore...');
    
    // Add each emotion to Firestore with a custom ID
    for (const emotion of defaultEmotions) {
      console.log(`Adding emotion: ${emotion.name}`);
      await emotionsRef.doc(emotion.name.toLowerCase()).set(emotion);
    }
    
    console.log('API route: Emotions initialization completed');
    return NextResponse.json({ message: 'Emotions initialized successfully' });
  } catch (error: any) {
    const errorMessage = error?.message || 'Unknown error occurred';
    console.error('API route: Error initializing emotions:', {
      message: errorMessage,
      error
    });
    return NextResponse.json(
      { 
        error: 'Failed to initialize emotions',
        details: errorMessage,
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    console.log('API route: Starting emotions deletion...');

    const emotionsRef = firebaseAdmin.db.collection(EMOTIONS_COLLECTION);
    const existingEmotions = await emotionsRef.get();
    
    // Delete all existing emotions
    const batch = firebaseAdmin.db.batch();
    existingEmotions.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();
    
    console.log('API route: Emotions deletion completed');
    return NextResponse.json({ message: 'Emotions deleted successfully' });
  } catch (error: any) {
    const errorMessage = error?.message || 'Unknown error occurred';
    console.error('API route: Error deleting emotions:', {
      message: errorMessage,
      error
    });
    return NextResponse.json(
      { 
        error: 'Failed to delete emotions',
        details: errorMessage,
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
} 