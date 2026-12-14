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
      logger.error('Invalid Firebase token', error as Error, { context: 'ADMIN_SEND_NOTIFICATION' });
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
      logger.warn('Non-admin user attempted to send notification', { 
        context: 'ADMIN_SEND_NOTIFICATION', 
        userId 
      });
      return NextResponse.json(
        { success: false, error: 'Admin access required' },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { title, message } = body;

    // Validate input
    if (!title || !message || typeof title !== 'string' || typeof message !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Valid title and message required' },
        { status: 400 }
      );
    }

    if (title.length > 100 || message.length > 500) {
      return NextResponse.json(
        { success: false, error: 'Title must be ≤100 chars, message must be ≤500 chars' },
        { status: 400 }
      );
    }

    // Create unique notification ID for tracking
    const notificationId = `admin_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date();

    logger.info('Admin sending notification to all users', { 
      context: 'ADMIN_SEND_NOTIFICATION', 
      adminUserId: userId,
      notificationId,
      title: title.substring(0, 50) + (title.length > 50 ? '...' : ''),
      messageLength: message.length
    });

    // Get all users with notifications enabled and FCM tokens
    // [2025-07-01] Updated: Get all users and filter in code for FCM tokens
    // since we can't easily query for fcmTokens array in Firestore
    const usersSnapshot = await db.collection('users').get();

    if (usersSnapshot.empty) {
      logger.info('No users found with notifications enabled', { context: 'ADMIN_SEND_NOTIFICATION' });
      return NextResponse.json({
        success: true,
        sentCount: 0,
        failedCount: 0,
        message: 'No users with notifications enabled found'
      });
    }

    // Prepare tokens and send notifications
    const messaging = getMessaging();
    const tokens: string[] = [];
    const userIds: string[] = [];
    const userEmails: (string | null)[] = []; // [2025-06-25] Phase 2 Fix: Collect user emails for iOS tracking
    const seenTokens = new Set<string>(); // Track tokens to prevent duplicates
    const seenUsers = new Set<string>(); // Track users to prevent duplicates

    logger.info('Processing user tokens for notification', {
      context: 'ADMIN_SEND_NOTIFICATION',
      totalUsers: usersSnapshot.size
    });

    usersSnapshot.forEach(doc => {
      const userData = doc.data();
      const userId = doc.id;
      
      // Skip if we've already processed this user
      if (seenUsers.has(userId)) {
        logger.warn('Duplicate user found, skipping', {
          context: 'ADMIN_SEND_NOTIFICATION',
          userId: userId
        });
        return;
      }
      
      // [2025-07-01] Multi-device FCM token support for manual notifications - NO LEGACY
      // Check if user has notifications enabled
      if (userData.notificationPreferences?.enabled === false) {
        logger.debug('User skipped - notifications disabled', {
          context: 'ADMIN_SEND_NOTIFICATION',
          userId: userId
        });
        return;
      }
      
      // Debug: Log user data structure
      logger.debug('Processing user for manual notification', {
        context: 'ADMIN_SEND_NOTIFICATION',
        userId: userId,
        hasNewTokensArray: !!(userData.fcmTokens && Array.isArray(userData.fcmTokens)),
        newTokensCount: userData.fcmTokens ? userData.fcmTokens.length : 0,
        userDataKeys: Object.keys(userData || {})
      });
      
      // Collect all tokens for this user (new format ONLY)
      const allTokens: Array<{
        token: string;
        deviceType: string;
        deviceId: string;
      }> = [];
      
      // Collect new multi-device tokens (ONLY token source now)
      if (userData.fcmTokens && Array.isArray(userData.fcmTokens) && userData.fcmTokens.length > 0) {
        logger.debug('Found fcmTokens array', {
          context: 'ADMIN_SEND_NOTIFICATION',
          userId: userId,
          tokenCount: userData.fcmTokens.length
        });
        
        for (let i = 0; i < userData.fcmTokens.length; i++) {
          const tokenData = userData.fcmTokens[i];
          logger.debug(`Processing fcmTokens[${i}]`, {
            context: 'ADMIN_SEND_NOTIFICATION',
            userId: userId,
            tokenIndex: i,
            hasToken: !!tokenData?.token,
            deviceType: tokenData?.deviceType,
            deviceId: tokenData?.deviceId,
            tokenKeys: Object.keys(tokenData || {})
          });
          
          if (tokenData && tokenData.token && typeof tokenData.token === 'string') {
            allTokens.push({
              token: tokenData.token,
              deviceType: tokenData.deviceType || 'unknown',
              deviceId: tokenData.deviceId || 'unknown'
            });
            
            logger.debug('Added token from fcmTokens array', {
              context: 'ADMIN_SEND_NOTIFICATION',
              userId: userId,
              deviceType: tokenData.deviceType,
              tokenPrefix: tokenData.token.substring(0, 20) + '...'
            });
          } else {
            logger.warn('Invalid token data in fcmTokens array', {
              context: 'ADMIN_SEND_NOTIFICATION',
              userId: userId,
              tokenIndex: i,
              tokenData: tokenData
            });
          }
        }
      } else {
        logger.debug('No valid fcmTokens array found', {
          context: 'ADMIN_SEND_NOTIFICATION',
          userId: userId,
          fcmTokensType: typeof userData.fcmTokens,
          isArray: Array.isArray(userData.fcmTokens)
        });
      }
      
      logger.debug('Token collection summary for user', {
        context: 'ADMIN_SEND_NOTIFICATION',
        userId: userId,
        totalTokensFound: allTokens.length,
        deviceTypes: allTokens.map(t => t.deviceType)
      });
      
      // Add tokens to final arrays (no deduplication needed since only one source now)
      for (const tokenData of allTokens) {
        if (!seenTokens.has(tokenData.token)) {
          tokens.push(tokenData.token);
          userIds.push(userId);
          userEmails.push(userData.email || null);
          seenTokens.add(tokenData.token);
          seenUsers.add(userId);
          
          logger.debug('Added user token for manual notification', {
            context: 'ADMIN_SEND_NOTIFICATION',
            userId: userId,
            deviceType: tokenData.deviceType,
            deviceId: tokenData.deviceId,
            tokenPrefix: tokenData.token.substring(0, 20) + '...'
          });
        } else {
          logger.warn('Duplicate FCM token found, skipping', {
            context: 'ADMIN_SEND_NOTIFICATION',
            userId: userId,
            deviceType: tokenData.deviceType,
            tokenPrefix: tokenData.token.substring(0, 20) + '...'
          });
        }
      }
      
      if (allTokens.length === 0) {
        logger.debug('User skipped - no valid FCM tokens found', {
          context: 'ADMIN_SEND_NOTIFICATION',
          userId: userId,
          hasNewTokens: !!(userData.fcmTokens && userData.fcmTokens.length > 0)
        });
      }
    });

    if (tokens.length === 0) {
      logger.info('No valid FCM tokens found', { context: 'ADMIN_SEND_NOTIFICATION' });
      return NextResponse.json({
        success: true,
        sentCount: 0,
        failedCount: 0,
        message: 'No valid FCM tokens found'
      });
    }

    // Create notification tracking record BEFORE sending
    const notificationRecord = {
      id: notificationId,
      type: 'admin_manual',
      title: title.trim(),
      message: message.trim(),
      sentBy: userId,
      sentAt: timestamp,
      targetUserCount: tokens.length,
      targetUserIds: userIds,
      targetUserEmails: userEmails.filter(email => email), // [2025-06-25] Phase 2 Fix: Store user emails for analytics
      status: 'sending',
      // Results will be updated after sending
      successCount: 0,
      failureCount: 0,
      clickCount: 0,
      failedTokens: [],
      createdAt: timestamp,
      updatedAt: timestamp
    };

    try {
      await db.collection('notificationTracking').doc(notificationId).set(notificationRecord);
      logger.info('Notification tracking record created', { 
        context: 'ADMIN_SEND_NOTIFICATION',
        notificationId
      });
    } catch (trackingError) {
      logger.error('Failed to create notification tracking record', trackingError as Error, {
        context: 'ADMIN_SEND_NOTIFICATION',
        notificationId
      });
      // Continue with sending even if tracking fails
    }

    logger.info(`Sending notification to ${tokens.length} users`, { 
      context: 'ADMIN_SEND_NOTIFICATION',
      notificationId,
      tokenCount: tokens.length,
      uniqueTokens: seenTokens.size,
      uniqueUsers: seenUsers.size,
      totalUsersProcessed: usersSnapshot.size
    });

    // Create individual messages for each user to include user-specific tracking
    const messages = tokens.map((token, index) => ({
      token,
      // [2025-06-25] iOS Duplicate Fix: Remove top-level notification to prevent duplicate notifications on iOS
      // notification: {
      //   title: title.trim(),
      //   body: message.trim()
      // },
      data: {
        // Add notification ID and user ID for click tracking
        notificationId: notificationId,
        userId: userIds[index], // Include user ID for tracking
        userEmail: userEmails[index] || '', // [2025-06-25] Phase 2 Fix: Include email for iOS tracking
        type: 'admin_manual',
        clickTrackingUrl: `/api/notifications/track-click?id=${notificationId}&uid=${userIds[index]}${userEmails[index] ? `&email=${encodeURIComponent(userEmails[index]!)}` : ''}` // [2025-06-25] Phase 2 Fix: Include email in tracking URL
      },
      // iOS-specific configuration (APNS)
      apns: {
        payload: {
          aps: {
            alert: {
              title: title.trim(),
              body: message.trim()
            },
            badge: 1,
            sound: 'default',
            category: 'ADMIN_NOTIFICATION'
          },
          // [2025-06-25] Phase 2 Fix: Enhanced iOS payload with email for reliable tracking
          notificationId: notificationId,
          userId: userIds[index],
          userEmail: userEmails[index] || '', // Include email directly in iOS payload
          type: 'admin_manual',
          clickTrackingUrl: `/api/notifications/track-click?id=${notificationId}&uid=${userIds[index]}${userEmails[index] ? `&email=${encodeURIComponent(userEmails[index]!)}` : ''}` // [2025-06-25] Phase 2 Fix: Include email in iOS payload tracking URL
        },
        fcm_options: {
          // iOS-compatible click action
          // [2025-06-28] Fix: Shorten analytics label to avoid FCM character limit (50 chars max)
          analytics_label: `admin_manual_${new Date().toISOString().slice(2, 4)}${String(new Date().getMonth() + 1).padStart(2, '0')}${String(new Date().getDate()).padStart(2, '0')}`
        }
      },
      // Web push configuration (for browsers)
      webpush: {
        fcmOptions: {
          // [2025-06-25] Phase 2 Fix: Enhanced web push link with email for tracking
          link: `/api/notifications/track-click?id=${notificationId}&uid=${userIds[index]}${userEmails[index] ? `&email=${encodeURIComponent(userEmails[index]!)}` : ''}`
        },
        notification: {
          title: title.trim(), // [2025-06-25] iOS Duplicate Fix: Add title/body to webpush since removed from top-level
          body: message.trim(), // [2025-06-25] iOS Duplicate Fix: Add title/body to webpush since removed from top-level
          icon: '/favicon.ico',
          tag: `admin-notification-${notificationId}`,
          silent: false,
          vibrate: [200, 100, 200],
          // [2025-06-25] Phase 2 Fix: Enhanced web notification data with email
          data: {
            notificationId: notificationId,
            userId: userIds[index],
            userEmail: userEmails[index] || '', // Include email for web tracking
            type: 'admin_manual'
          }
        }
      },
      // Android-specific configuration
      android: {
        priority: 'high' as const,
        notification: {
          title: title.trim(), // [2025-06-25] iOS Duplicate Fix: Add title/body to Android since removed from top-level
          body: message.trim(), // [2025-06-25] iOS Duplicate Fix: Add title/body to Android since removed from top-level
          icon: '/favicon.ico',
          color: '#0066cc',
          tag: `admin-notification-${notificationId}`,
          click_action: `/api/notifications/track-click?id=${notificationId}&uid=${userIds[index]}${userEmails[index] ? `&email=${encodeURIComponent(userEmails[index]!)}` : ''}`, // [2025-06-25] Phase 2 Fix: Include email in Android click action
          channel_id: 'admin_notifications'
        },
        data: {
          notificationId: notificationId,
          userId: userIds[index],
          userEmail: userEmails[index] || '', // [2025-06-25] Phase 2 Fix: Include email for Android tracking
          type: 'admin_manual',
          clickTrackingUrl: `/api/notifications/track-click?id=${notificationId}&uid=${userIds[index]}${userEmails[index] ? `&email=${encodeURIComponent(userEmails[index]!)}` : ''}` // [2025-06-25] Phase 2 Fix: Include email in Android data tracking URL
        }
      }
    }));

    try {
      const response = await messaging.sendEach(messages);
      
      logger.info('Admin notification sent', { 
        context: 'ADMIN_SEND_NOTIFICATION',
        notificationId,
        successCount: response.successCount,
        failureCount: response.failureCount,
        totalTokens: tokens.length
      });

      // Collect failed tokens for tracking
      const failedTokens: string[] = [];
      const failedUserIds: string[] = [];
      if (response.failureCount > 0) {
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            failedTokens.push(tokens[idx]);
            failedUserIds.push(userIds[idx]);
            logger.warn(`Failed to send to token: ${tokens[idx].substring(0, 20)}...`, {
              context: 'ADMIN_SEND_NOTIFICATION',
              notificationId,
              error: resp.error?.message,
              userId: userIds[idx]
            });
          }
        });
      }

      // Update notification tracking record with results
      try {
        await db.collection('notificationTracking').doc(notificationId).update({
          status: 'completed',
          successCount: response.successCount,
          failureCount: response.failureCount,
          failedTokens: failedTokens,
          failedUserIds: failedUserIds,
          completedAt: new Date(),
          updatedAt: new Date()
        });
        
        logger.info('Notification tracking record updated with results', { 
          context: 'ADMIN_SEND_NOTIFICATION',
          notificationId,
          successCount: response.successCount,
          failureCount: response.failureCount
        });
      } catch (updateError) {
        logger.error('Failed to update notification tracking record', updateError as Error, {
          context: 'ADMIN_SEND_NOTIFICATION',
          notificationId
        });
      }

      return NextResponse.json({
        success: true,
        details: {
          notificationId: notificationId, // Return tracking ID
          sentCount: response.successCount,
          failedCount: response.failureCount,
          totalUsers: tokens.length,
          uniqueTokens: seenTokens.size,
          uniqueUsers: seenUsers.size,
          totalUsersProcessed: usersSnapshot.size,
          trackingEnabled: true
        },
        message: `Notification sent to ${response.successCount} users`,
        // Legacy fields for backward compatibility
        notificationId: notificationId,
        sentCount: response.successCount,
        failedCount: response.failureCount,
        totalUsers: tokens.length,
        trackingEnabled: true
      });

    } catch (messagingError) {
      logger.error('Failed to send admin notification', messagingError as Error, { 
        context: 'ADMIN_SEND_NOTIFICATION',
        notificationId,
        tokenCount: tokens.length
      });
      
      // Update tracking record with failure
      try {
        await db.collection('notificationTracking').doc(notificationId).update({
          status: 'failed',
          error: (messagingError as Error).message,
          failedAt: new Date(),
          updatedAt: new Date()
        });
      } catch (updateError) {
        logger.error('Failed to update tracking record with failure', updateError as Error, {
          context: 'ADMIN_SEND_NOTIFICATION',
          notificationId
        });
      }
      
      return NextResponse.json(
        { success: false, error: 'Failed to send notification' },
        { status: 500 }
      );
    }

  } catch (error) {
    logger.error('Error in admin send notification API', error as Error, { context: 'ADMIN_SEND_NOTIFICATION' });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 