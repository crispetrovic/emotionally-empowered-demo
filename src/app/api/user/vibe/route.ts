import { NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function POST(request: Request) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify the token and get the user
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedToken.uid;
    console.log('Setting vibe for user:', { userId, email: decodedToken.email });

    // Get the vibe message from the request body
    const { vibe } = await request.json();
    if (!vibe) {
      return NextResponse.json({ error: 'No vibe provided' }, { status: 400 });
    }
    console.log('Received vibe message:', vibe);

    // Get the current user document
    const userRef = firebaseAdmin.db.collection('users').doc(userId);
    const userDoc = await userRef.get();
    console.log('User document exists:', userDoc.exists);
    
    if (!userDoc.exists) {
      // Create new user document with vibe and basic user info
      const userData = {
        userId,
        email: decodedToken.email,
        firstName: decodedToken.name?.split(' ')[0] || '',
        lastName: decodedToken.name?.split(' ').slice(1).join(' ') || '',
        displayName: decodedToken.name || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        subscriptionStatus: 'free',
        entryCount: 0,
        vibe: {
          current: vibe,
          history: [{
            vibe,
            timestamp: new Date().toISOString()
          }]
        }
      };
      
      await userRef.set(userData);
      console.log('[Vibe API] Created new user document with vibe');
    } else {
      // Update existing user document
      const userData = userDoc.data();
      const updates: Record<string, any> = {
        updatedAt: new Date().toISOString(),
        vibe: {
          current: vibe,
          history: [
            ...(userData?.vibe?.history || []),
            {
              vibe,
              timestamp: new Date().toISOString()
            }
          ]
        }
      };

      // Update displayName if it's missing or different from firstName + lastName
      const currentDisplayName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();
      if (!userData?.displayName || userData.displayName !== currentDisplayName) {
        updates.displayName = currentDisplayName;
      }

      await userRef.update(updates);
      console.log('[Vibe API] Updated user document with new vibe');
    }

    console.log('Successfully updated user vibe');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating user vibe:', error);
    return NextResponse.json(
      { error: 'Failed to update vibe' },
      { status: 500 }
    );
  }
} 