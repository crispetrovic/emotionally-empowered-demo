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
      logger.error('Invalid Firebase token', error as Error, { context: 'TEST_iOS_NOTIFICATION' });
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    const adminUserId = decodedToken.uid;

    // Check if user is admin
    const adminUserRef = db.collection('users').doc(adminUserId);
    const adminUserDoc = await adminUserRef.get();
    
    if (!adminUserDoc.exists || !adminUserDoc.data()?.isAdmin) {
      logger.warn('Non-admin user attempted to test iOS notification', { 
        context: 'TEST_iOS_NOTIFICATION', 
        userId: adminUserId 
      });
      return NextResponse.json(
        { success: false, error: 'Admin access required' },
        { status: 403 }
      );
    }

    // Get current user's FCM token for testing
    const currentUserData = adminUserDoc.data();
    if (!currentUserData?.fcmToken) {
      return NextResponse.json(
        { success: false, error: 'No FCM token found for current user' },
        { status: 400 }
      );
    }

    const testNotificationId = `ios-test-${Date.now()}`;
    const timestamp = new Date();

    logger.info('Sending iOS test notification', {
      context: 'TEST_iOS_NOTIFICATION',
      adminUserId,
      testNotificationId,
      userAgent: request.headers.get('user-agent')
    });

    // Create enhanced test message with all platform configurations
    const testMessage = {
      token: currentUserData.fcmToken,
      notification: {
        title: "🍎 iOS Test Notification",
        body: "Testing email tracking on iOS. Click to verify!"
      },
      data: {
        notificationId: testNotificationId,
        userId: adminUserId,
        type: 'ios_test',
        clickTrackingUrl: `/api/notifications/track-click?id=${testNotificationId}&uid=${adminUserId}`,
        testTimestamp: timestamp.toISOString()
      },
      // iOS-specific configuration (APNS)
      apns: {
        payload: {
          aps: {
            alert: {
              title: "🍎 iOS Test Notification",
              body: "Testing email tracking on iOS. Click to verify!"
            },
            badge: 1,
            sound: 'default',
            category: 'IOS_TEST',
            'mutable-content': 1, // Enable rich notifications
            'content-available': 1 // Background processing
          },
          // Custom data for iOS - ensures user ID is available on click
          notificationId: testNotificationId,
          userId: adminUserId,
          userEmail: currentUserData.email || 'unknown',
          type: 'ios_test',
          clickTrackingUrl: `/api/notifications/track-click?id=${testNotificationId}&uid=${adminUserId}`,
          testTimestamp: timestamp.toISOString()
        },
        fcm_options: {
          // [2025-06-28] Fix: Shorten analytics label to avoid FCM character limit (50 chars max)
        analytics_label: `ios_test_${new Date().toISOString().slice(2, 4)}${String(new Date().getMonth() + 1).padStart(2, '0')}${String(new Date().getDate()).padStart(2, '0')}`
        }
      },
      // Web push configuration
      webpush: {
        fcmOptions: {
          link: `/api/notifications/track-click?id=${testNotificationId}&uid=${adminUserId}`
        },
        notification: {
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: 'ios-test',
          requireInteraction: true, // Keep notification visible for testing
          data: {
            notificationId: testNotificationId,
            userId: adminUserId,
            userEmail: currentUserData.email || 'unknown',
            type: 'ios_test'
          }
        }
      },
      // Android configuration
      android: {
        priority: 'high' as const,
        notification: {
          icon: '/favicon.ico',
          color: '#ff6600', // Orange color for test
          tag: 'ios-test',
          click_action: `/api/notifications/track-click?id=${testNotificationId}&uid=${adminUserId}`,
          channel_id: 'test_notifications'
        },
        data: {
          notificationId: testNotificationId,
          userId: adminUserId,
          userEmail: currentUserData.email || 'unknown',
          type: 'ios_test',
          clickTrackingUrl: `/api/notifications/track-click?id=${testNotificationId}&uid=${adminUserId}`
        }
      }
    };

    // Create tracking record
    const trackingRecord = {
      id: testNotificationId,
      type: 'ios_test',
      title: "🍎 iOS Test Notification",
      message: "Testing email tracking on iOS. Click to verify!",
      sentBy: adminUserId,
      sentAt: timestamp,
      targetUserCount: 1,
      targetUserIds: [adminUserId],
      status: 'sending',
      successCount: 0,
      failureCount: 0,
      clickCount: 0,
      failedTokens: [],
      failedUserIds: [],
      createdAt: timestamp,
      updatedAt: timestamp,
      testData: {
        purpose: 'ios_email_tracking_test',
        adminUserEmail: currentUserData.email,
        userAgent: request.headers.get('user-agent')
      }
    };

    try {
      await db.collection('notificationTracking').doc(testNotificationId).set(trackingRecord);
    } catch (trackingError) {
      logger.error('Failed to create test tracking record', trackingError as Error, {
        context: 'TEST_iOS_NOTIFICATION',
        testNotificationId
      });
    }

    // Send the test notification
    try {
      const messaging = getMessaging();
      
      // [2025-01-06] Enhanced error logging for iOS push notification debugging
      logger.info('Attempting to send iOS test notification', {
        context: 'TEST_iOS_NOTIFICATION',
        testNotificationId,
        adminUserId,
        fcmToken: currentUserData.fcmToken.substring(0, 20) + '...',
        messageConfig: {
          hasApns: !!testMessage.apns,
          hasWebpush: !!testMessage.webpush,
          hasAndroid: !!testMessage.android,
          hasNotification: !!testMessage.notification,
          hasData: !!testMessage.data
        }
      });
      
      const response = await messaging.send(testMessage);
      
      // Update tracking record with success
      await db.collection('notificationTracking').doc(testNotificationId).update({
        status: 'completed',
        successCount: 1,
        failureCount: 0,
        completedAt: new Date(),
        updatedAt: new Date(),
        messageId: response
      });

      logger.info('iOS test notification sent successfully', {
        context: 'TEST_iOS_NOTIFICATION',
        testNotificationId,
        adminUserId,
        messageId: response
      });

      return NextResponse.json({
        success: true,
        testNotificationId,
        message: 'iOS test notification sent! Check your device and click the notification.',
        trackingUrl: `/api/admin/notification-clicks/${testNotificationId}`,
        expectedEmail: currentUserData.email
      });

    } catch (sendError) {
      // [2025-01-06] Enhanced error details for iOS debugging
      const errorDetails = {
        message: (sendError as Error).message,
        name: (sendError as Error).name,
        stack: (sendError as Error).stack,
        code: (sendError as any).code,
        details: (sendError as any).details,
        errorInfo: (sendError as any).errorInfo
      };
      
      // Update tracking record with failure
      await db.collection('notificationTracking').doc(testNotificationId).update({
        status: 'failed',
        failureCount: 1,
        error: (sendError as Error).message,
        errorDetails: errorDetails,
        failedAt: new Date(),
        updatedAt: new Date()
      });

      logger.error('Failed to send iOS test notification', sendError as Error, {
        context: 'TEST_iOS_NOTIFICATION',
        testNotificationId,
        adminUserId,
        errorDetails,
        fcmToken: currentUserData.fcmToken.substring(0, 20) + '...'
      });

      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to send test notification', 
          details: (sendError as Error).message,
          fullErrorDetails: errorDetails
        },
        { status: 500 }
      );
    }

  } catch (error) {
    logger.error('Error in iOS test notification API', error as Error, { context: 'TEST_iOS_NOTIFICATION' });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 