import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import logger from '@/utils/logger';

const { auth: adminAuth, db } = firebaseAdmin;

// [2025-01-06] Fix iOS Safari push notifications: Ensure dynamic rendering for request-specific data
// Routes that access request.headers MUST be dynamic in Next.js 15
// iOS Safari requires proper request handling for FCM operations
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // Get the authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Authorization header required' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify the Firebase token
    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(token);
    } catch (error) {
      logger.error('Invalid Firebase token', error as Error, { context: 'NOTIFICATIONS_PREFERENCES_API' });
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    const userId = decodedToken.uid;

    // Parse request body
    const body = await request.json();
    const preferences = body;

    // Validate preferences structure
    const validKeys = ['dailyReminders', 'morningTime', 'eveningTime', 'timezone', 'enabled'];
    const invalidKeys = Object.keys(preferences).filter(key => !validKeys.includes(key));
    
    if (invalidKeys.length > 0) {
      return NextResponse.json(
        { success: false, error: `Invalid preference keys: ${invalidKeys.join(', ')}` },
        { status: 400 }
      );
    }

    // Update notification preferences in user document
    const userRef = db.collection('users').doc(userId);
    
    try {
      // Build the update object with proper field paths
      const updateData: { [key: string]: any } = {};
      Object.entries(preferences).forEach(([key, value]) => {
        updateData[`notificationPreferences.${key}`] = value;
      });
      
      await userRef.update(updateData);

      logger.info('Notification preferences updated successfully', { 
        context: 'NOTIFICATIONS_PREFERENCES_API', 
        userId,
        preferences
      });

      return NextResponse.json({
        success: true
      });

    } catch (firestoreError) {
      // If update fails, try to create the document
      try {
        await userRef.set({
          notificationPreferences: preferences
        }, { merge: true });

        logger.info('Notification preferences saved successfully (document created)', { 
          context: 'NOTIFICATIONS_PREFERENCES_API', 
          userId,
          preferences
        });

        return NextResponse.json({
          success: true
        });

      } catch (createError) {
        logger.error('Failed to save notification preferences', createError as Error, { 
          context: 'NOTIFICATIONS_PREFERENCES_API', 
          userId 
        });
        
        return NextResponse.json(
          { success: false, error: 'Failed to save notification preferences' },
          { status: 500 }
        );
      }
    }

  } catch (error) {
    logger.error('Error in notification preferences API', error as Error, { context: 'NOTIFICATIONS_PREFERENCES_API' });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve notification preferences
export async function GET(request: NextRequest) {
  try {
    // Get the authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Authorization header required' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify the Firebase token
    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(token);
    } catch (error) {
      logger.error('Invalid Firebase token', error as Error, { context: 'NOTIFICATIONS_PREFERENCES_API' });
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    const userId = decodedToken.uid;

    // Get user document
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return NextResponse.json({
        success: true,
        preferences: {
          dailyReminders: true,
          enabled: true
        }
      });
    }

    const userData = userDoc.data();
    
    return NextResponse.json({
      success: true,
      preferences: userData?.notificationPreferences || {
        dailyReminders: true,
        enabled: true
      }
    });

  } catch (error) {
    logger.error('Error getting notification preferences', error as Error, { context: 'NOTIFICATIONS_PREFERENCES_API' });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 