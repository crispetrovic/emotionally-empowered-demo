import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function POST(request: NextRequest) {
  try {
    // Get authorization token
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token) as { isAdmin?: boolean; uid: string; email?: string };
    const adminEmail = decodedToken.email;
    
    // Check if the calling user is an admin using the custom claim
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    // Get request body with target user and admin status
    const body = await request.json();
    const { targetEmail, isAdmin } = body;
    
    if (!targetEmail) {
      return NextResponse.json({ error: 'Target email is required' }, { status: 400 });
    }
    
    if (typeof isAdmin !== 'boolean') {
      return NextResponse.json({ error: 'isAdmin must be a boolean' }, { status: 400 });
    }
    
    // Get the target user by email
    const targetUser = await firebaseAdmin.auth.getUserByEmail(targetEmail);
    
    // Set the custom claim
    await firebaseAdmin.setCustomUserClaims(targetUser.uid, { isAdmin });
    
    // Log the action for audit
    console.log(`Admin status updated for ${targetEmail} to ${isAdmin} by ${adminEmail}`);
    
    return NextResponse.json({
      success: true,
      message: `Admin status updated for ${targetEmail}`,
      isAdmin: isAdmin
    });
    
  } catch (error: any) {
    console.error('Error setting admin status:', error);
    
    return NextResponse.json({
      error: 'Failed to set admin status',
      message: error.message
    }, { status: 500 });
  }
} 