export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { Auth } from 'firebase-admin/auth';
import { Firestore } from 'firebase-admin/firestore';

// Get auth and db from firebaseAdmin
const auth = firebaseAdmin.auth;
const db = firebaseAdmin.db;

export async function POST(request: NextRequest) {
  try {
    console.log('backdate-challenges endpoint called');
    
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      console.log('No authorization token provided');
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    console.log('Token received');
    
    // Verify the token and get the user
    console.log('Verifying token...');
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedToken.uid;
    console.log('Token verified. User:', { email: decodedToken.email, userId });
    
    // Check if the user is an admin using custom claims
    console.log('Checking admin status');
    if (decodedToken.isAdmin !== true) {
      console.log('User is not an admin');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    console.log('Admin status confirmed');

    // Get lessonId from request body
    console.log('Parsing request body...');
    const body = await request.json();
    const lessonId = body.lessonId;
    console.log('Request body parsed:', body);
    console.log('Lesson ID received:', lessonId, 'type:', typeof lessonId);

    if (!lessonId || ![1, 2, 3, 4].includes(Number(lessonId))) {
      console.log('Invalid lesson ID:', lessonId);
      return NextResponse.json({ error: 'Invalid lesson ID. Must be 1, 2, 3, or 4.' }, { status: 400 });
    }
    console.log('Lesson ID validation passed:', lessonId);

    // First, ensure the lesson has showChallengeTimer set to true
    console.log('Updating lesson settings...');
    const lessonRef = firebaseAdmin.db.collection('lessons').doc(String(lessonId));
    await lessonRef.set({
      showChallengeTimer: true,
      updatedAt: new Date().toISOString(),
      updatedBy: decodedToken.email
    }, { merge: true });
    console.log('Lesson settings updated for lesson:', lessonId);

    // Get the user's document reference
    console.log('Getting user challenge document for user:', userId);
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    
    // Get current document
    console.log('Fetching existing document...');
    const docSnap = await userChallengesRef.get();
    console.log('Document exists:', docSnap.exists);
    
    // Create completions for the past days
    console.log('Creating backdated completions...');
    const completions = [];
    
    if (Number(lessonId) === 3 || Number(lessonId) === 4) {
      // For lessons 3 and 4, only create one completion (today)
      const completionEntry = {
        lessonId: Number(lessonId),
        userId,
        completedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      console.log(`Adding single completion for lesson ${lessonId}:`, completionEntry);
      completions.push(completionEntry);
      
      // Special handling for lesson 4 - also add a flag to userSettings
      if (Number(lessonId) === 4) {
        console.log('Adding lesson4Completed flag to userSettings');
        await firebaseAdmin.db.collection('userSettings').doc(userId).set({
          lesson4Completed: true,
          lesson4CompletedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }, { merge: true });
      }
    } else {
      // For lessons 1 and 2, create 6 backdated completions for the past 6 days
      for (let i = 6; i >= 1; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const completionEntry = {
          lessonId: Number(lessonId),
          userId,
          completedAt: date.toISOString(),
          createdAt: date.toISOString(),
          updatedAt: date.toISOString()
        };
        console.log(`Adding completion for day -${i}:`, completionEntry);
        completions.push(completionEntry);
      }
    }
    console.log('Created', completions.length, 'backdated completions');
    
    // Update or create the user's document
    if (docSnap.exists) {
      console.log('Document exists, updating...');
      const userData = docSnap.data();
      console.log('Existing userData:', userData);
      const existingCompletions = userData?.completions || [];
      console.log('Existing completions count:', existingCompletions.length);
      
      // Log existing completions for debugging
      if (existingCompletions.length > 0) {
        console.log('First few existing completions:');
        existingCompletions.slice(0, 3).forEach((c: any, i: number) => {
          console.log(`Existing completion ${i}:`, {
            lessonId: c.lessonId,
            type: typeof c.lessonId,
            completedAt: c.completedAt
          });
        });
      }
      
      // Filter out any existing completions for this lesson
      console.log('Filtering out completions for lesson:', Number(lessonId));
      const filteredCompletions = existingCompletions.filter((c: any) => {
        const match = c.lessonId !== Number(lessonId);
        if (!match) {
          console.log('Filtering out completion:', c);
        }
        return match;
      });
      
      console.log('Filtered completions count:', filteredCompletions.length, 
                 '(removed', existingCompletions.length - filteredCompletions.length, 'completions)');
      
      // Add the new backdated completions
      const updatedCompletions = [...filteredCompletions, ...completions];
      console.log('Final completions count:', updatedCompletions.length);
      
      console.log('Updating document with new completions...');
      await userChallengesRef.update({
        completions: updatedCompletions,
        updatedAt: new Date().toISOString()
      });
      console.log('Document updated successfully');
    } else {
      // Create new document if it doesn't exist
      console.log('Document does not exist, creating new one...');
      await userChallengesRef.set({
        completions: completions,
        updatedAt: new Date().toISOString()
      });
      console.log('New document created successfully');
    }
    
    console.log('Backdate operation completed successfully for lesson:', lessonId);
    return NextResponse.json({ 
      success: true,
      message: `Successfully backdated lesson ${lessonId} completions`
    });
  } catch (error) {
    console.error('Error backdating completions:', error);
    return NextResponse.json(
      { error: 'Failed to backdate completions', details: String(error) },
      { status: 500 }
    );
  }
}