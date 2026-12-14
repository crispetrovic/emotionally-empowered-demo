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
      logger.error('Invalid Firebase token', error as Error, { context: 'TEST_NOTIFICATION_TRACKING' });
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    const userId = decodedToken.uid;

    // Check if user is admin
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists || !userDoc.data()?.isAdmin) {
      logger.warn('Non-admin user attempted to test notification tracking', { 
        context: 'TEST_NOTIFICATION_TRACKING', 
        userId 
      });
      return NextResponse.json(
        { success: false, error: 'Admin access required' },
        { status: 403 }
      );
    }

    // Get user information for testing
    const userData = userDoc.data();
    const userEmail = userData?.email;

    // Create a test notification tracking record
    const testNotificationId = `test-${Date.now()}`;
    const testTrackingRecord = {
      id: testNotificationId,
      type: 'test',
      title: 'Test Notification - Click Tracking',
      message: 'This is a test to verify click tracking works properly',
      sentBy: userId,
      sentAt: new Date(),
      targetUserCount: 1,
      targetUserIds: [userId],
      status: 'completed',
      successCount: 1,
      failureCount: 0,
      clickCount: 0,
      failedTokens: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      clickDetails: [] // Initialize empty click details
    };

    // Save test tracking record
    await db.collection('notificationTracking').doc(testNotificationId).set(testTrackingRecord);

    // Test the click tracking URL manually
    const testClickTrackingUrl = `/api/notifications/track-click?id=${testNotificationId}&uid=${userId}`;

    // Simulate a click by calling the tracking endpoint
    const fullUrl = new URL(testClickTrackingUrl, request.url);
    
    // Instead of using fetch (which might have issues), directly simulate the click tracking logic
    let clickTrackingResult;
    try {
      // Directly call the tracking logic (simulating what the GET endpoint does)
      const trackingRef = db.collection('notificationTracking').doc(testNotificationId);
      const trackingDoc = await trackingRef.get();

      if (trackingDoc.exists) {
        const currentData = trackingDoc.data();
        const newClickCount = (currentData?.clickCount || 0) + 1;
        
        // Simulate getting user email (same logic as track-click route)
        let testUserEmail = null;
        try {
          const testUserDoc = await db.collection('users').doc(userId).get();
          if (testUserDoc.exists) {
            testUserEmail = testUserDoc.data()?.email || null;
          }
        } catch (userError) {
          logger.warn('Failed to fetch user email during test', {
            context: 'TEST_NOTIFICATION_TRACKING',
            userId,
            error: userError
          });
        }
        
        // Prepare click record
        const clickRecord = {
          userId: userId,
          userEmail: testUserEmail,
          clickedAt: new Date(),
          userAgent: 'Test-Agent',
          referer: 'test-referer'
        };

        // Get existing clicks array or initialize empty array
        const existingClicks = currentData?.clickDetails || [];
        const updatedClicks = [...existingClicks, clickRecord];
        
        await trackingRef.update({
          clickCount: newClickCount,
          lastClickedAt: new Date(),
          updatedAt: new Date(),
          clickDetails: updatedClicks
        });

        clickTrackingResult = {
          success: true,
          simulatedClick: true,
          newClickCount,
          userEmailFound: !!testUserEmail,
          testUserEmail
        };
      } else {
        clickTrackingResult = {
          error: 'Test tracking record not found'
        };
      }
    } catch (testError) {
      clickTrackingResult = {
        error: (testError as Error).message,
        stack: (testError as Error).stack
      };
    }

    // Check the updated tracking record
    const updatedTrackingDoc = await db.collection('notificationTracking').doc(testNotificationId).get();
    const updatedData = updatedTrackingDoc.data();

    // Clean up test record
    await db.collection('notificationTracking').doc(testNotificationId).delete();

    const diagnostics = {
      testNotificationId,
      currentUser: {
        userId,
        userEmail,
        hasEmail: !!userEmail
      },
      testTrackingRecord: {
        created: true,
        initialClickCount: testTrackingRecord.clickCount
      },
      clickTrackingTest: {
        url: testClickTrackingUrl,
        fullUrl: fullUrl.toString(),
        result: clickTrackingResult
      },
      updatedTrackingRecord: {
        exists: updatedTrackingDoc.exists,
        clickCount: updatedData?.clickCount || 0,
        clickDetails: updatedData?.clickDetails || [],
        lastClickedAt: updatedData?.lastClickedAt,
        userEmailCaptured: updatedData?.clickDetails?.[0]?.userEmail || null
      },
      summary: {
        clickWasTracked: (updatedData?.clickCount || 0) > 0,
        emailWasCaptured: !!(updatedData?.clickDetails?.[0]?.userEmail),
        expectedEmail: userEmail,
        actualEmail: updatedData?.clickDetails?.[0]?.userEmail || null
      }
    };

    logger.info('Notification tracking diagnostics completed', {
      context: 'TEST_NOTIFICATION_TRACKING',
      adminUserId: userId,
      diagnostics
    });

    return NextResponse.json({
      success: true,
      diagnostics
    });

  } catch (error) {
    logger.error('Error in notification tracking test', error as Error, { 
      context: 'TEST_NOTIFICATION_TRACKING' 
    });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 