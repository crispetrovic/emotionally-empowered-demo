export const dynamic = 'force-dynamic';

import firebaseAdmin from '@/lib/firebase-admin';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('__session')?.value;
    
    if (!sessionCookie) {
      return NextResponse.json({ isAuthenticated: false }, { status: 401 });
    }

    const decodedClaims = await firebaseAdmin.auth.verifySessionCookie(sessionCookie);
    return NextResponse.json({ 
      isAuthenticated: true, 
      user: {
        uid: decodedClaims.uid,
        email: decodedClaims.email
      }
    });
  } catch (error) {
    console.error('Session verification error:', error);
    return NextResponse.json({ 
      isAuthenticated: false,
      error: 'Invalid session'
    }, { 
      status: 401 
    });
  }
} 