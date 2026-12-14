import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { auth } from '@/lib/firebase';
import * as admin from 'firebase-admin';

export async function GET(request: NextRequest) {
  try {
    // Check Firebase Admin status
    const adminStatus = {
      initialized: admin.apps.length > 0,
      authAvailable: typeof firebaseAdmin.auth !== 'undefined',
      dbAvailable: typeof firebaseAdmin.db !== 'undefined',
      firestore: typeof firebaseAdmin.db.collection === 'function',
      auth: typeof firebaseAdmin.auth.verifyIdToken === 'function'
    };
    
    // Check environment variables (redacted)
    const envVars = {
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ? 'set' : 'missing',
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL ? 'set' : 'missing',
      privateKey: process.env.FIREBASE_PRIVATE_KEY ? 'set' : 'missing',
    };
    
    // Check client-side Firebase connection
    const clientStatus = {
      initialized: auth !== undefined,
      authAvailable: auth !== undefined && typeof auth.onAuthStateChanged === 'function'
    };
    
    return NextResponse.json({
      adminStatus,
      envVars,
      clientStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error checking Firebase status:', error);
    return NextResponse.json({
      error: 'Failed to check Firebase status',
      details: error instanceof Error ? error.message : String(error),
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
} 