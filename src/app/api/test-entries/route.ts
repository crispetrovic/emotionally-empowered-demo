export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

// Use only emotions that exist in the database
const emotions = ['GRATEFUL', 'HAPPY', 'CALM', 'ANXIOUS', 'SAD', 'ANGRY', 'EXCITED', 'PROUD', 'AFRAID', 'EMBARRASSED', 'LONELY', 'NEUTRAL'];

// Use only locations that exist in the application
const locations = ['HOME', 'WORK', 'SCHOOL', 'OUTDOORS', 'OTHER'];
const actions = ['log', 'empowerment', 'affirmation', 'root-cause'];

// Helper function to format a date as YYYY-MM-DD
function formatDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

// POST /api/test-entries
export async function POST(request: NextRequest) {
  try {
    // Get the session cookie
    const sessionCookie = request.cookies.get('__session')?.value;
    console.log('Session cookie:', sessionCookie ? 'Present' : 'Missing');

    if (!sessionCookie) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Verify the session cookie and get the user
    const decodedClaim = await firebaseAdmin.auth.verifySessionCookie(sessionCookie);
    const userId = decodedClaim.uid;
    console.log('Creating test entries for user:', userId);

    const now = new Date();
    const entries = [];

    // Create exactly one entry for each of the last 7 days
    // We'll ensure we have exactly 7 consecutive days of entries for lesson 4 testing
    for (let i = 0; i < 7; i++) {
      // Create entry for day i ago
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      
      const timestamp = date.toISOString();
      const dateString = formatDateString(date);
      
      // Create 1-2 entries per day (to test multiple entries on some days)
      const entriesPerDay = i < 3 ? 2 : 1; // 2 entries for the 3 most recent days
      
      for (let j = 0; j < entriesPerDay; j++) {
        // Add a few hours difference for multiple entries on same day
        const entryDate = new Date(date);
        if (j > 0) entryDate.setHours(entryDate.getHours() - j * 3);
        
        const entryTimestamp = entryDate.toISOString();
        
        const entry = {
          emotion: emotions[Math.floor(Math.random() * emotions.length)],
          location: locations[Math.floor(Math.random() * locations.length)],
          action: actions[Math.floor(Math.random() * actions.length)],
          summary: `Journal entry for ${dateString} (#${j+1})`,
          description: `This is a test journal entry created for ${dateString} to test lesson 4 completion.`,
          timestamp: entryTimestamp,
          date: dateString, // Explicit YYYY-MM-DD format
          userId,
          isFavorite: Math.random() > 0.8 // 20% chance of being favorite
        };
        
        entries.push(entry);
        console.log(`Created entry for ${dateString} (#${j+1}) with timestamp ${entryTimestamp}`);
      }
    }

    // Sort entries by timestamp (newest first)
    entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Add entries to Firestore
    const addedEntries = [];
    for (const entry of entries) {
      // Use the correct collection path structure
      const docRef = await firebaseAdmin.db.collection(`users/${userId}/entries`).add(entry);
      addedEntries.push({
        id: docRef.id,
        ...entry
      });
      console.log(`Added entry to Firestore: id=${docRef.id}, date=${entry.date}`);
    }

    // Update user's entry count
    const userRef = firebaseAdmin.db.collection('users').doc(userId);
    const userDoc = await userRef.get();
    const userData = userDoc.data() || {};
    const currentCount = userData.entryCount || 0;
    
    await userRef.update({
      entryCount: currentCount + entries.length,
      updatedAt: new Date().toISOString()
    });
    
    console.log(`Updated user entry count to ${currentCount + entries.length}`);

    return NextResponse.json({ 
      success: true,
      message: `Successfully added ${entries.length} test entries across 7 days`,
      addedEntries: addedEntries.length,
      dates: Array.from(new Set(entries.map(e => e.date))).sort()
    });
  } catch (error) {
    console.error('Failed to create test entries:', error);
    return NextResponse.json(
      { error: 'Failed to create test entries' },
      { status: 500 }
    );
  }
} 