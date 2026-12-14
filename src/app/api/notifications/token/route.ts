import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import logger from '@/utils/logger';

const { auth: adminAuth, db } = firebaseAdmin;

// [2025-01-06] Fix iOS Safari push notifications: Ensure dynamic rendering for request-specific data
// Routes that access request.headers MUST be dynamic in Next.js 15
// iOS Safari requires proper request handling for FCM token operations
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
      logger.error('Invalid Firebase token', error as Error, { context: 'FCM_API' });
      return NextResponse.json(
        { success: false, error: 'Invalid authentication token' },
        { status: 401 }
      );
    }

    const userId = decodedToken.uid;

    // Parse request body
    const body = await request.json();
    const { token: fcmToken } = body;

    // Validate FCM token
    if (!fcmToken || typeof fcmToken !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Valid FCM token required' },
        { status: 400 }
      );
    }

    // Validate FCM token format (basic check)
    if (fcmToken.length < 100) {
      return NextResponse.json(
        { success: false, error: 'Invalid FCM token format' },
        { status: 400 }
      );
    }

    // [2025-06-28] Multi-device FCM token support
    // Generate device identifier based on user agent and other factors
    const userAgent = request.headers.get('user-agent') || '';
    const deviceType = userAgent.includes('iPhone') || userAgent.includes('iPad') ? 'ios' : 
                      userAgent.includes('Android') ? 'android' : 'desktop';
    const deviceId = `${deviceType}_${fcmToken.substring(0, 20)}`;
    
    // Save FCM token to user document with multi-device support
    const userRef = db.collection('users').doc(userId);
    
    try {
      // Get current user data to preserve existing tokens
      const userDoc = await userRef.get();
      const userData = userDoc.exists ? userDoc.data() : {};
      
      // Initialize or update fcmTokens array
      const existingTokens = userData?.fcmTokens || [];
      
      // Remove any existing token for this device type
      const filteredTokens = existingTokens.filter((tokenData: any) => 
        tokenData.deviceId !== deviceId && tokenData.token !== fcmToken
      );
      
      // Add new token data
      const newTokenData = {
        token: fcmToken,
        deviceId: deviceId,
        deviceType: deviceType,
        userAgent: userAgent.substring(0, 200), // Truncate to avoid size limits
        createdAt: new Date().toISOString(),
        lastUsed: new Date().toISOString()
      };
      
      const updatedTokens = [...filteredTokens, newTokenData];
      
      await userRef.update({
        // [2025-07-01] REMOVED: Legacy fcmToken was causing duplicates by auto-reappearing
        // fcmToken: fcmToken,
        // fcmTokenUpdatedAt: new Date().toISOString(),
        fcmTokens: updatedTokens,
        // Initialize notification preferences if they don't exist
        'notificationPreferences.dailyReminders': true,
        'notificationPreferences.enabled': true
      });

      logger.info('FCM token saved successfully', { 
        context: 'FCM_API', 
        userId,
        tokenLength: fcmToken.length,
        deviceType,
        deviceId,
        totalTokens: updatedTokens.length
      });

      return NextResponse.json({
        success: true
      });

    } catch (firestoreError) {
      // If update fails, try to create the document
      try {
        const newTokenData = {
          token: fcmToken,
          deviceId: deviceId,
          deviceType: deviceType,
          userAgent: userAgent.substring(0, 200),
          createdAt: new Date().toISOString(),
          lastUsed: new Date().toISOString()
        };
        
        await userRef.set({
          // [2025-07-01] REMOVED: Legacy fcmToken was causing duplicates by auto-reappearing  
          // fcmToken: fcmToken,
          // fcmTokenUpdatedAt: new Date().toISOString(),
          fcmTokens: [newTokenData], // Initialize with first device
          notificationPreferences: {
            dailyReminders: true,
            enabled: true
          }
        }, { merge: true });

        logger.info('FCM token saved successfully (document created)', { 
          context: 'FCM_API', 
          userId,
          tokenLength: fcmToken.length,
          deviceType,
          deviceId
        });

        return NextResponse.json({
          success: true
        });

      } catch (createError) {
        logger.error('Failed to save FCM token', createError as Error, { 
          context: 'FCM_API', 
          userId,
          deviceType,
          deviceId 
        });
        
        return NextResponse.json(
          { success: false, error: 'Failed to save FCM token' },
          { status: 500 }
        );
      }
    }

  } catch (error) {
    logger.error('Error in FCM token API', error as Error, { context: 'FCM_API' });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve current FCM token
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
      logger.error('Invalid Firebase token', error as Error, { context: 'FCM_API' });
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
        fcmToken: null,
        preferences: {
          dailyReminders: true,
          enabled: true
        }
      });
    }

    const userData = userDoc.data();
    
    // [2025-06-28] Multi-device FCM token support
    // Check if current device has a token in the new multi-device system
    const userAgent = request.headers.get('user-agent') || '';
    const deviceType = userAgent.includes('iPhone') || userAgent.includes('iPad') ? 'ios' : 
                      userAgent.includes('Android') ? 'android' : 'desktop';
    
    let currentDeviceToken = userData?.fcmToken || null; // Fallback to legacy token
    let hasCurrentDeviceToken = false;
    
    // Check if current device has a token in the new fcmTokens array
    if (userData?.fcmTokens && Array.isArray(userData.fcmTokens)) {
      const deviceToken = userData.fcmTokens.find((tokenData: any) => 
        tokenData.deviceType === deviceType && tokenData.token
      );
      
      if (deviceToken) {
        currentDeviceToken = deviceToken.token;
        hasCurrentDeviceToken = true;
        
        // Update last used timestamp for this device
        try {
          const updatedTokens = userData.fcmTokens.map((tokenData: any) => {
            if (tokenData.deviceType === deviceType && tokenData.token === deviceToken.token) {
              return { ...tokenData, lastUsed: new Date().toISOString() };
            }
            return tokenData;
          });
          
          await userRef.update({
            fcmTokens: updatedTokens,
            fcmTokenUpdatedAt: new Date().toISOString()
          });
        } catch (updateError) {
          logger.warn('Failed to update token last used timestamp', { context: 'FCM_API', userId });
        }
      }
    }
    
    return NextResponse.json({
      success: true,
      fcmToken: currentDeviceToken,
      hasCurrentDeviceToken,
      deviceType,
      totalDeviceTokens: userData?.fcmTokens?.length || 0,
      preferences: userData?.notificationPreferences || {
        dailyReminders: true,
        enabled: true
      }
    });

  } catch (error) {
    logger.error('Error getting FCM token', error as Error, { context: 'FCM_API' });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 