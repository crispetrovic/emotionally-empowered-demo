import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

export async function POST(request: NextRequest) {
  try {
    // Get the token from the Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify the token
    const decodedToken = await firebaseAdmin.verifyAuthToken(token) as { uid: string; email?: string; name?: string };
    const userId = decodedToken.uid;
    
    if (!userId) {
      return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });
    }
    
    // Parse the request body to get firstName and lastName
    const body = await request.json();
    const { firstName, lastName } = body;
    
    // Set default claims for newly registered user
    // All new users start with isAdmin = false
    await firebaseAdmin.setCustomUserClaims(userId, { isAdmin: false });
    
    // Create or update the Firestore user document with email, firstName, lastName, and createdAt
    const userRef = firebaseAdmin.db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    // Prepare the user data
    const userData = {
      userId,
      email: decodedToken.email,
      firstName,
      lastName,
      displayName: `${firstName} ${lastName}`, // Add displayName for compatibility
      createdAt: new Date().toISOString(),
      subscriptionStatus: 'free',
      entryCount: 0,
      lastLoginAt: new Date().toISOString(),
      updatedAt: new Date().toISOString() // Add updatedAt for tracking changes
    };

    if (!userDoc.exists) {
      // Create new user document
      await userRef.set(userData);
      console.log(`[REGISTER] Created new user document for ${userId}`);
    } else {
      // Update existing user document
      const existingData = userDoc.data();
      const updates: Record<string, any> = {};
      
      // Only update if fields are missing or different
      if (!existingData?.email) updates.email = userData.email;
      if (!existingData?.firstName || existingData.firstName !== firstName) updates.firstName = firstName;
      if (!existingData?.lastName || existingData.lastName !== lastName) updates.lastName = lastName;
      if (!existingData?.displayName || existingData.displayName !== userData.displayName) {
        updates.displayName = userData.displayName;
      }
      if (!existingData?.createdAt) updates.createdAt = userData.createdAt;
      
      // Always update these fields
      updates.lastLoginAt = userData.lastLoginAt;
      updates.updatedAt = userData.updatedAt;

      if (Object.keys(updates).length > 0) {
        await userRef.update(updates);
        console.log(`[REGISTER] Updated user document for ${userId}`);
      }
    }
    
    // Log the registration
    console.log(`[REGISTER] User registration completed for ${userId}`);
    
    return NextResponse.json({
      success: true,
      message: 'User registration completed with default permissions'
    });
    
  } catch (error: any) {
    console.error('[REGISTER] Error during user registration:', error);
    
    return NextResponse.json({
      error: 'Failed to complete registration',
      message: error.message
    }, { status: 500 });
  }
} 