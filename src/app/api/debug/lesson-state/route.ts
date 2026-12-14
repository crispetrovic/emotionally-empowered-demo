// [2024-06-09] Updated to use direct instance pattern for db per .cursorrules and .vercelbuild428
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { DocumentData, QueryDocumentSnapshot } from 'firebase-admin/firestore';

export async function GET(request: NextRequest) {
  try {
    // Get the Firebase ID token from the Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedClaim = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedClaim.uid;
    
    // Get all relevant documents
    const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
    const userSettingsDoc = await firebaseAdmin.db.collection('userSettings').doc(userId).get();
    const userChallengesDoc = await firebaseAdmin.db.collection('userChallenges').doc(userId).get();
    
    // Get lessons to check completion status
    const lessonsSnapshot = await firebaseAdmin.db.collection('lessons').get();
    const lessons = lessonsSnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => ({ 
      id: doc.id, 
      ...(doc.data() as Record<string, any>) 
    }));
    
    // Get entries to check completion progress
    const entriesSnapshot = await firebaseAdmin.db
      .collection('entries')
      .where('userId', '==', userId)
      .orderBy('date', 'desc')
      .get();
    
    const entries = entriesSnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => ({ 
      id: doc.id, 
      ...(doc.data() as { date?: string }) 
    })) as Array<{ id: string; date?: string }>;
    
    // Get unique entry dates for lesson 4 tracking
    const uniqueDates = new Set<string>();
    entries.forEach((entry: { date?: string }) => {
      if (entry.date) {
        uniqueDates.add(entry.date.split('T')[0]);
      }
    });
    
    // Get legacy completions
    const legacyCompletionsSnapshot = await firebaseAdmin.db
      .collection('userChallenges')
      .where('userId', '==', userId)
      .where('type', '==', 'lesson')
      .get();
    
    const legacyCompletions = legacyCompletionsSnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => ({ 
      id: doc.id, 
      ...(doc.data() as Record<string, any>) 
    }));
    
    // Format the data for response
    const debugData = {
      user: userDoc.exists ? userDoc.data() : null,
      userSettings: userSettingsDoc.exists ? userSettingsDoc.data() : null,
      userChallenges: userChallengesDoc.exists ? userChallengesDoc.data() : null,
      unifiedCompletions: userChallengesDoc.exists ? userChallengesDoc.data()?.completions || [] : [],
      lessons: lessons.map((lesson: { id: string; title?: string }) => ({ id: lesson.id, title: lesson.title })),
      legacyCompletions,
      entryCount: entries.length,
      uniqueEntryDates: Array.from(uniqueDates),
      uniqueEntryDatesCount: uniqueDates.size
    };
    
    return NextResponse.json(debugData);
  } catch (error) {
    console.error('Error getting lesson state:', error);
    return NextResponse.json({ error: 'Failed to get lesson state' }, { status: 500 });
  }
} 