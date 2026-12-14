import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import logger from '@/utils/logger';

const { db } = firebaseAdmin;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const notificationId = searchParams.get('id');
    let userId = searchParams.get('uid'); // Get user ID from URL
    let userEmailFromUrl = searchParams.get('email'); // [2025-06-25] Phase 2 Fix: Get email from URL if provided
    
    // Extract additional data from headers that might be available on iOS
    const userAgent = request.headers.get('user-agent') || '';
    const referer = request.headers.get('referer') || '';
    const origin = request.headers.get('origin') || '';
    
    // iOS-specific: Try to extract user info from Authorization header if present
    const authHeader = request.headers.get('authorization');
    let userFromAuth = null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const firebaseAdmin = await import('@/lib/firebase-admin');
        const token = authHeader.split('Bearer ')[1];
        const decodedToken = await firebaseAdmin.default.auth.verifyIdToken(token);
        userFromAuth = {
          uid: decodedToken.uid,
          email: decodedToken.email
        };
        // Use authenticated user ID if no URL parameter provided
        if (!userId) {
          userId = decodedToken.uid;
        }
      } catch (authError) {
        logger.debug('Could not verify auth token in click tracking', {
          context: 'NOTIFICATION_CLICK_TRACKING',
          error: authError
        });
      }
    }

    if (!notificationId) {
      return NextResponse.json(
        { success: false, error: 'Notification ID required' },
        { status: 400 }
      );
    }

    // [2025-06-25] Phase 2 Fix: Enhanced user identification for iOS with email from payload
    let userEmail = null;
    let userSource = 'none';
    
    // First priority: Use email from URL parameter (from notification payload)
    if (userEmailFromUrl && userId) {
      userEmail = userEmailFromUrl;
      userSource = 'notification_payload';
    }
    // Second priority: Use authenticated user from token
    else if (userFromAuth) {
      userEmail = userFromAuth.email || null;
      userId = userFromAuth.uid;
      userSource = 'auth_token';
    }
    // Third priority: Use user ID from URL parameter (fetch email from database)
    // [2025-06-25] iOS Email Fix: Always try to fetch email for iOS clicks since URL params may not work
    else if (userId) {
      try {
        const firebaseAdmin = await import('@/lib/firebase-admin');
        const userDoc = await firebaseAdmin.default.db.collection('users').doc(userId).get();
        if (userDoc.exists) {
          userEmail = userDoc.data()?.email || null;
          userSource = 'database_lookup';
        }
      } catch (userError) {
        logger.warn('Failed to fetch user email for click tracking', {
          context: 'NOTIFICATION_CLICK_TRACKING',
          userId,
          error: userError
        });
      }
    }
    
    // [2025-06-25] iOS Email Fix: If we have userId but no email yet, do database lookup
    if (userId && !userEmail) {
      try {
        const firebaseAdmin = await import('@/lib/firebase-admin');
        const userDoc = await firebaseAdmin.default.db.collection('users').doc(userId).get();
        if (userDoc.exists) {
          userEmail = userDoc.data()?.email || null;
          userSource = userSource === 'none' ? 'database_fallback' : userSource;
        }
      } catch (fallbackError) {
        logger.debug('Fallback database lookup for email failed', {
          context: 'NOTIFICATION_CLICK_TRACKING',
          userId,
          error: fallbackError
        });
      }
    }
    // Fourth priority: Try to identify user by notification tracking record if it has limited target users
    else {
      try {
        const firebaseAdmin = await import('@/lib/firebase-admin');
        const trackingDoc = await firebaseAdmin.default.db.collection('notificationTracking').doc(notificationId).get();
        if (trackingDoc.exists) {
          const trackingData = trackingDoc.data();
                     // If this notification was sent to only one user, we can assume it's them
           if (trackingData?.targetUserIds && trackingData.targetUserIds.length === 1) {
             const targetUserId = trackingData.targetUserIds[0];
             if (targetUserId) {
               userId = targetUserId;
               const userDoc = await firebaseAdmin.default.db.collection('users').doc(targetUserId).get();
               if (userDoc.exists) {
                 userEmail = userDoc.data()?.email || null;
                 userSource = 'notification_targeting';
               }
             }
           }
        }
      } catch (fallbackError) {
        logger.debug('Could not identify user from notification targeting', {
          context: 'NOTIFICATION_CLICK_TRACKING',
          notificationId,
          error: fallbackError
        });
      }
    }

    logger.info('Notification click tracked with enhanced iOS support', { 
      context: 'NOTIFICATION_CLICK_TRACKING',
      notificationId,
      userId: userId || 'anonymous',
      userEmail: userEmail || 'unknown',
      userSource,
      userAgent: userAgent,
      referer: referer,
      origin: origin,
      platform: userAgent.includes('iPhone') ? 'iOS' : userAgent.includes('Android') ? 'Android' : 'Web'
    });

    // Update click count in tracking record
    try {
      const firebaseAdmin = await import('@/lib/firebase-admin');
      const trackingRef = firebaseAdmin.default.db.collection('notificationTracking').doc(notificationId);
      const trackingDoc = await trackingRef.get();

      if (trackingDoc.exists) {
        const currentData = trackingDoc.data();
        const newClickCount = (currentData?.clickCount || 0) + 1;
        
        // Prepare enhanced click record with iOS detection
        const clickRecord = {
          userId: userId || null,
          userEmail: userEmail || null,
          userSource: userSource, // Track how we identified the user
          clickedAt: new Date(),
          userAgent: userAgent,
          referer: referer,
          origin: origin,
          platform: userAgent.includes('iPhone') ? 'iOS' : 
                   userAgent.includes('Android') ? 'Android' : 
                   userAgent.includes('Mac') ? 'macOS' : 'Web'
        };

        // Get existing clicks array or initialize empty array
        const existingClicks = currentData?.clickDetails || [];
        const updatedClicks = [...existingClicks, clickRecord];
        
        await trackingRef.update({
          clickCount: newClickCount,
          lastClickedAt: new Date(),
          updatedAt: new Date(),
          clickDetails: updatedClicks // Store detailed click information
        });

        logger.info('Click count updated with enhanced user details', { 
          context: 'NOTIFICATION_CLICK_TRACKING',
          notificationId,
          userId: userId || 'anonymous',
          userEmail: userEmail || 'unknown',
          userSource,
          platform: clickRecord.platform,
          newClickCount
        });

        // Redirect to home page
        return NextResponse.redirect(new URL('/home', request.url));
      } else {
        logger.warn('Notification tracking record not found', { 
          context: 'NOTIFICATION_CLICK_TRACKING',
          notificationId,
          userId: userId || 'anonymous'
        });
        
        // Still redirect to home even if tracking fails
        return NextResponse.redirect(new URL('/home', request.url));
      }
    } catch (updateError) {
      logger.error('Failed to update click tracking', updateError as Error, {
        context: 'NOTIFICATION_CLICK_TRACKING',
        notificationId,
        userId: userId || 'anonymous'
      });
      
      // Still redirect to home even if tracking fails
      return NextResponse.redirect(new URL('/home', request.url));
    }

  } catch (error) {
    logger.error('Error in notification click tracking', error as Error, { 
      context: 'NOTIFICATION_CLICK_TRACKING' 
    });
    
    // Redirect to home even on error
    return NextResponse.redirect(new URL('/home', request.url));
  }
}

export async function POST(request: NextRequest) {
  // Alternative endpoint for programmatic click tracking
  try {
    const body = await request.json();
    const { notificationId, userId } = body;

    if (!notificationId) {
      return NextResponse.json(
        { success: false, error: 'Notification ID required' },
        { status: 400 }
      );
    }

    // Get user email if userId is provided (same as GET method)
    let userEmail = null;
    if (userId) {
      try {
        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
          userEmail = userDoc.data()?.email || null;
        }
      } catch (userError) {
        logger.warn('Failed to fetch user email for programmatic click tracking', {
          context: 'NOTIFICATION_CLICK_TRACKING',
          userId,
          error: userError
        });
      }
    }

    logger.info('Programmatic notification click tracked', { 
      context: 'NOTIFICATION_CLICK_TRACKING',
      notificationId,
      userId: userId || 'anonymous',
      userEmail: userEmail || 'unknown'
    });

    // Update click count
    try {
      const trackingRef = db.collection('notificationTracking').doc(notificationId);
      const trackingDoc = await trackingRef.get();

      if (trackingDoc.exists) {
        const currentData = trackingDoc.data();
        const newClickCount = (currentData?.clickCount || 0) + 1;
        
        // Prepare click record with user details (same as GET method)
        const clickRecord = {
          userId: userId || null,
          userEmail: userEmail || null,
          clickedAt: new Date(),
          userAgent: request.headers.get('user-agent'),
          referer: request.headers.get('referer')
        };

        // Get existing clicks array or initialize empty array
        const existingClicks = currentData?.clickDetails || [];
        const updatedClicks = [...existingClicks, clickRecord];
        
        await trackingRef.update({
          clickCount: newClickCount,
          lastClickedAt: new Date(),
          updatedAt: new Date(),
          clickDetails: updatedClicks // Store detailed click information
        });

        logger.info('Programmatic click count updated with user details', { 
          context: 'NOTIFICATION_CLICK_TRACKING',
          notificationId,
          userId: userId || 'anonymous',
          userEmail: userEmail || 'unknown',
          newClickCount
        });

        return NextResponse.json({
          success: true,
          clickCount: newClickCount,
          userEmail: userEmail // Return for debugging
        });
      } else {
        return NextResponse.json(
          { success: false, error: 'Notification tracking record not found' },
          { status: 404 }
        );
      }
    } catch (updateError) {
      logger.error('Failed to update programmatic click tracking', updateError as Error, {
        context: 'NOTIFICATION_CLICK_TRACKING',
        notificationId,
        userId: userId || 'anonymous'
      });
      
      return NextResponse.json(
        { success: false, error: 'Failed to update click tracking' },
        { status: 500 }
      );
    }

  } catch (error) {
    logger.error('Error in programmatic notification click tracking', error as Error, { 
      context: 'NOTIFICATION_CLICK_TRACKING' 
    });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 