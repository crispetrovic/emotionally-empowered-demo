import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin-fixed';

export async function GET(request: NextRequest) {
  console.log('[Firebase Test] Request received');
  
  try {
    // Test firestore connection
    console.log('[Firebase Test] Testing Firestore connection...');
    const testCollection = firebaseAdmin.db.collection('test');
    const testDoc = await testCollection.doc('firebase-test').get();
    
    // Test auth service
    console.log('[Firebase Test] Testing Auth service...');
    const authMethods = Object.keys(firebaseAdmin)
      .filter(key => typeof (firebaseAdmin as any)[key] === 'function');
    
    // Return success with diagnostics
    return NextResponse.json({
      success: true,
      message: 'Firebase Admin is functioning correctly',
      timestamp: new Date().toISOString(),
      diagnostics: {
        firestoreConnected: true,
        authMethods,
        testDocExists: testDoc.exists,
      }
    });
  } catch (error) {
    console.error('[Firebase Test] Error testing Firebase Admin:', error);
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
} 