import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import logger from '@/utils/logger';

const { auth: adminAuth, db } = firebaseAdmin;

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
      logger.error('Invalid Firebase token', error as Error, { context: 'DEBUG_USER_NOTIFICATION_STATUS' });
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
        debug: {
          userExists: false,
          userId: userId,
          message: 'User document does not exist in Firestore'
        }
      });
    }

    const userData = userDoc.data();
    
    // Analyze notification status
    const debug = {
      userExists: true,
      userId: userId,
      userEmail: userData?.email || 'Not found',
      
      // FCM Token status
      hasFcmToken: !!userData?.fcmToken,
      fcmTokenLength: userData?.fcmToken ? userData.fcmToken.length : 0,
      fcmTokenPreview: userData?.fcmToken ? userData.fcmToken.substring(0, 20) + '...' : 'None',
      fcmTokenUpdatedAt: userData?.fcmTokenUpdatedAt || 'Never',
      
      // Notification preferences
      notificationPreferences: userData?.notificationPreferences || 'Not set',
      notificationsEnabled: userData?.notificationPreferences?.enabled !== false,
      dailyRemindersEnabled: userData?.notificationPreferences?.dailyReminders !== false,
      
      // Would be included in admin notifications?
      wouldReceiveAdminNotifications: !!(
        userData?.fcmToken && 
        typeof userData.fcmToken === 'string' &&
        userData?.notificationPreferences?.enabled !== false
      ),
      
      // Additional debug info
      timezone: userData?.timezone || 'Not set',
      isAdmin: userData?.isAdmin || false,
      
      // Raw data for debugging
      rawNotificationPreferences: userData?.notificationPreferences,
      hasValidFcmTokenType: typeof userData?.fcmToken === 'string'
    };

    logger.info('User notification status debug', {
      context: 'DEBUG_USER_NOTIFICATION_STATUS',
      userId,
      debug
    });

    return NextResponse.json({
      success: true,
      debug
    });

  } catch (error) {
    logger.error('Error in user notification status debug', error as Error, { 
      context: 'DEBUG_USER_NOTIFICATION_STATUS' 
    });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 