import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Get the session cookie
    const sessionCookie = request.cookies.get('__session')?.value;

    if (!sessionCookie) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Verify the session cookie and get the user
    const decodedClaim = await firebaseAdmin.auth.verifySessionCookie(sessionCookie);
    const userId = decodedClaim.uid;

    const body = await request.json();
    
    // Validate the update data
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid update data' }, { status: 400 });
    }

    // If updating empowerment plan, validate required fields
    if (body.empowermentPlan) {
      const { goal, strengths, challenges, resources, actionSteps } = body.empowermentPlan;
      if (!goal || !strengths || !challenges || !resources || !actionSteps) {
        return NextResponse.json(
          { error: 'Missing required fields in empowerment plan' },
          { status: 400 }
        );
      }
    }
    
    // Update the entry in Firestore
    const resolvedParams = await params;
    const entryRef = firebaseAdmin.db.doc(`users/${userId}/entries/${resolvedParams.id}`);
    const entryDoc = await entryRef.get();

    if (!entryDoc.exists) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }

    // Add completedAt timestamp for empowerment plans
    if (body.empowermentPlan) {
      body.empowermentPlan.completedAt = new Date().toISOString();
    }

    await entryRef.update(body);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating entry:', error);
    return NextResponse.json(
      { error: 'Failed to update entry' },
      { status: 500 }
    );
  }
} 