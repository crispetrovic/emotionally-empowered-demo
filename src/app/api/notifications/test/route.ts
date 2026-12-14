import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { getMessaging } from 'firebase-admin/messaging';
import logger from '@/utils/logger';

const { auth: adminAuth, db } = firebaseAdmin;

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
      logger.error('Invalid Firebase token', error as Error, { context: 'TEST_NOTIFICATIONS_API' });
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    const userId = decodedToken.uid;

    // Parse request body
    const body = await request.json();
    const { title = 'Test Notification', body: messageBody = 'This is a test notification!' } = body;

    // Get user's FCM token
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'User document not found' },
        { status: 404 }
      );
    }

    const userData = userDoc.data();
    const fcmToken = userData?.fcmToken;

    if (!fcmToken) {
      return NextResponse.json(
        { success: false, error: 'No FCM token found for user' },
        { status: 400 }
      );
    }

    // Check if user has notifications enabled
    if (userData?.notificationPreferences?.enabled === false) {
      return NextResponse.json(
        { success: false, error: 'User has disabled notifications' },
        { status: 400 }
      );
    }

    // Send test notification using Firebase Admin
    try {
      const messaging = getMessaging();
      
      const message = {
        token: fcmToken,
        notification: {
          title: title,
          body: messageBody
        },
        webpush: {
          fcmOptions: {
            link: process.env.NEXT_PUBLIC_URL || 'https://localhost:3000'
          },
          notification: {
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: 'test-notification',
            requireInteraction: false
          }
        }
      };

      const response = await messaging.send(message);
      
      logger.info('Test notification sent successfully', { 
        context: 'TEST_NOTIFICATIONS_API', 
        userId,
        messageId: response
      });

      return NextResponse.json({
        success: true,
        messageId: response,
        message: 'Test notification sent successfully'
      });

    } catch (messagingError) {
      logger.error('Failed to send test notification', messagingError as Error, { 
        context: 'TEST_NOTIFICATIONS_API', 
        userId 
      });
      
      return NextResponse.json(
        { success: false, error: 'Failed to send notification' },
        { status: 500 }
      );
    }

  } catch (error) {
    logger.error('Error in test notifications API', error as Error, { context: 'TEST_NOTIFICATIONS_API' });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 