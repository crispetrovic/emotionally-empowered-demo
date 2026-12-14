import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function GET(request: NextRequest) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token) as { isAdmin?: boolean; uid: string; email?: string };
    
    // Check if the user is an admin using the custom claim
    if (decodedToken.isAdmin !== true) {
      // For debugging during migration, log more details about token
      console.log('Admin access denied, token claims:', decodedToken);
      
      return NextResponse.json({ 
        error: 'Unauthorized',
        message: 'This endpoint requires admin privileges'
      }, { status: 403 });
    }
    
    // User is an admin - continue with admin-only operations
    return NextResponse.json({
      success: true,
      message: 'Admin API access granted',
      user: {
        uid: decodedToken.uid,
        email: decodedToken.email,
        adminStatus: true
      }
    });
    
  } catch (error: any) {
    console.error('Admin API error:', error);
    
    return NextResponse.json({
      error: 'Server error',
      message: error.message
    }, { status: 500 });
  }
} 