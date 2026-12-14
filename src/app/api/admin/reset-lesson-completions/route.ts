export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { Auth } from 'firebase-admin/auth';
import { Firestore } from 'firebase-admin/firestore';

// [2024-06-09] Updated to use direct instance pattern per .cursorrules and .vercelbuild428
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
    const adminEmail = decodedToken.email;
    const userId = decodedToken.uid;
    
    // Check if the user is an admin using isAdmin claim
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Get lessonId from request body
    const body = await request.json();
    const lessonId = body.lessonId;

    // Validate lesson ID
    if (!lessonId || (lessonId !== 1 && lessonId !== 2 && lessonId !== 3 && lessonId !== 4 && lessonId !== 5)) {
      return NextResponse.json({ error: 'Invalid lesson ID. Must be 1, 2, 3, 4, or 5.' }, { status: 400 });
    }

    // Get the user's document reference
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const userRef = firebaseAdmin.db.collection('users').doc(userId);
    const lessonRef = firebaseAdmin.db.collection('lessons').doc(String(lessonId));
    
    // Get current documents
    const docSnap = await userChallengesRef.get();
    const userDoc = await userRef.get();
    
    // Reset the lesson's showChallengeTimer flag and completion status
    await lessonRef.update({
      showChallengeTimer: true,
      isCompleted: false,
      completedAt: null,
      status: 'not-started',  // Reset the status
      progress: 0,            // Reset progress
      updatedAt: new Date().toISOString(),
      updatedBy: adminEmail
    });
    
    if (docSnap.exists) {
      const userData = docSnap.data();
      const completions = userData?.completions || [];
      
      // Filter out completions for the specified lesson
      const updatedCompletions = completions.filter(
        (c: any) => String(c.lessonId) !== String(lessonId) && Number(c.lessonId) !== Number(lessonId)
      );
      
      // Create a complete reset object
      const resetData = {
        completions: updatedCompletions,
        latestCompletions: {
          ...(userData?.latestCompletions || {}),
          [lessonId]: null // Remove the specified lesson from latest completions
        },
        [`lesson${lessonId}Completed`]: false, // Reset the lesson completion flag
        [`lesson${lessonId}CompletedAt`]: null, // Reset completion timestamp
        [`lesson${lessonId}Progress`]: 0, // Reset progress
        [`lesson${lessonId}Started`]: false, // Reset started flag
        [`lesson${lessonId}TotalCompletions`]: 0, // Reset total completions counter
        [`lesson${lessonId}Status`]: 'not-started', // Reset status
        updatedAt: new Date().toISOString()
      };

      // Remove any other fields related to this lesson's completion
      if (userData?.[`lesson${lessonId}Timer`]) {
        resetData[`lesson${lessonId}Timer`] = null;
      }
      if (userData?.[`lesson${lessonId}Challenge`]) {
        resetData[`lesson${lessonId}Challenge`] = null;
      }
      if (userData?.[`lesson${lessonId}CompletionData`]) {
        resetData[`lesson${lessonId}CompletionData`] = null;
      }

      // Update document with complete reset
      await userChallengesRef.update(resetData);
    } else {
      // If document doesn't exist, create it with default state
      await userChallengesRef.set({
        completions: [],
        latestCompletions: {},
        [`lesson${lessonId}Completed`]: false,
        [`lesson${lessonId}CompletedAt`]: null,
        [`lesson${lessonId}Progress`]: 0,
        [`lesson${lessonId}Started`]: false,
        [`lesson${lessonId}TotalCompletions`]: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }

    // Also update the user document to reset completion status
    if (userDoc.exists) {
      const updates: any = {
        updatedAt: new Date().toISOString()
      };

      // If this was their last completed lesson, reset that field
      if (userDoc.data()?.lastLessonCompleted === Number(lessonId)) {
        updates.lastLessonCompleted = null;
        updates.lastLessonCompletedAt = null;
      }

      // Reset the total challenges completed count by subtracting the completions for this lesson
      const currentCompletions = docSnap.exists ? 
        (docSnap.data()?.completions || []).filter((c: any) => c.lessonId === Number(lessonId)).length : 
        0;
      
      if (currentCompletions > 0) {
        const currentTotal = userDoc.data()?.totalChallengesCompleted || 0;
        updates.totalChallengesCompleted = Math.max(0, currentTotal - currentCompletions);
      }

      // Ensure lesson is marked as not completed in user document
      updates[`lesson${lessonId}Completed`] = false;
      updates[`lesson${lessonId}CompletedAt`] = null;

      await userRef.update(updates);
    }

    // If this is lesson 4, we also need to additionally reset the lesson4Completed flag in userSettings
    if (lessonId === 4) {
      console.log(`Resetting lesson 4 completion record and userSettings flags.`);
      
      // Reset the lesson4Completed flag in userSettings
      await firebaseAdmin.db.collection('userSettings').doc(userId).set({
        lesson4Completed: false,
        lesson4CompletedAt: null,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      
      // Also remove any specific lesson 4 completion records in userChallenges
      const lesson4Completions = firebaseAdmin.db.collection('userChallenges')
        .where('userId', '==', userId)
        .where('lessonId', '==', 4);
      
      const lesson4Docs = await lesson4Completions.get();
      
      // Delete any individual completion documents
      const deletePromises: Promise<FirebaseFirestore.WriteResult>[] = [];
      lesson4Docs.forEach((doc: any) => {
        console.log(`Deleting lesson 4 completion record: ${doc.id}`);
        deletePromises.push(firebaseAdmin.db.collection('userChallenges').doc(doc.id).delete());
      });
      
      if (deletePromises.length > 0) {
        await Promise.all(deletePromises);
        console.log(`Deleted ${deletePromises.length} lesson 4 completion records`);
      }
    }

    // Ensure all lesson 5 data is reset
    if (lessonId === 5) {
      // Remove specific lesson 5 records
      const lesson5Completions = firebaseAdmin.db.collection('userChallenges')
        .where('userId', '==', userId)
        .where('lessonId', '==', 5);
      
      const lesson5Docs = await lesson5Completions.get();
      
      const deletePromises: Promise<FirebaseFirestore.WriteResult>[] = [];
      lesson5Docs.forEach((doc: any) => {
        console.log(`Deleting lesson 5 completion record: ${doc.id}`);
        deletePromises.push(firebaseAdmin.db.collection('userChallenges').doc(doc.id).delete());
      });
      
      if (deletePromises.length > 0) {
        await Promise.all(deletePromises);
        console.log(`Deleted ${deletePromises.length} lesson 5 completion records`);
      }

      // Also clear journal entries associated with lesson 5
      const entriesRef = firebaseAdmin.db.collection('entries')
        .where('userId', '==', userId)
        .where('lessonId', '==', 5);
      
      const entriesDocs = await entriesRef.get();
      
      const deleteEntryPromises: Promise<FirebaseFirestore.WriteResult>[] = [];
      entriesDocs.forEach((doc: any) => {
        console.log(`Deleting lesson 5 journal entry: ${doc.id}`);
        deleteEntryPromises.push(firebaseAdmin.db.collection('entries').doc(doc.id).delete());
      });
      
      if (deleteEntryPromises.length > 0) {
        await Promise.all(deleteEntryPromises);
        console.log(`Deleted ${deleteEntryPromises.length} lesson 5 journal entries`);
      }
    }

    return NextResponse.json({ 
      success: true,
      message: `Successfully reset lesson ${lessonId} completions`
    });
  } catch (error) {
    console.error('Error resetting completions:', error);
    return NextResponse.json(
      { error: 'Failed to reset completions' },
      { status: 500 }
    );
  }
}