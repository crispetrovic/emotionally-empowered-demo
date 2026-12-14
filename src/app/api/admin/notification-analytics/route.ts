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
      logger.error('Invalid Firebase token', error as Error, { context: 'NOTIFICATION_ANALYTICS' });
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
      logger.warn('Non-admin user attempted to access notification analytics', { 
        context: 'NOTIFICATION_ANALYTICS', 
        userId 
      });
      return NextResponse.json(
        { success: false, error: 'Admin access required' },
        { status: 403 }
      );
    }

    // Get query parameters for filtering and pagination
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10'); // Default 10 per page
    const page = parseInt(searchParams.get('page') || '1'); // Default to page 1
    const days = parseInt(searchParams.get('days') || '30');

    // Validate pagination parameters
    const maxLimit = 50; // Maximum records per page
    const maxTotalRecords = 160; // Maximum total records to consider
    const validLimit = Math.min(Math.max(limit, 1), maxLimit);
    const validPage = Math.max(page, 1);

    // Calculate date range
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    logger.info('Fetching notification analytics with pagination', {
      context: 'NOTIFICATION_ANALYTICS',
      adminUserId: userId,
      limit: validLimit,
      page: validPage,
      days,
      startDate: startDate.toISOString()
    });

    try {
      // First, get total count for pagination (limited to maxTotalRecords)
      const totalCountQuery = db.collection('notificationTracking')
        .where('sentAt', '>=', startDate)
        .orderBy('sentAt', 'desc')
        .limit(maxTotalRecords);

      const totalCountSnapshot = await totalCountQuery.get();
      const totalRecords = Math.min(totalCountSnapshot.size, maxTotalRecords);
      const totalPages = Math.ceil(totalRecords / validLimit);

      // Get notification tracking records for the current page
      const trackingQuery = db.collection('notificationTracking')
        .where('sentAt', '>=', startDate)
        .orderBy('sentAt', 'desc')
        .limit(maxTotalRecords); // Get up to 160 records, then slice client-side

      const trackingSnapshot = await trackingQuery.get();

      if (trackingSnapshot.empty) {
        return NextResponse.json({
          success: true,
          analytics: {
            totalNotifications: 0,
            completedNotifications: 0,
            failedNotifications: 0,
            totalSent: 0,
            totalFailed: 0,
            totalClicks: 0,
            averageClickRate: 0,
            successRate: 0,
            scheduledNotifications: 0,
            manualNotifications: 0,
            recentNotifications: [],
            dateRange: {
              startDate: startDate.toISOString(),
              endDate: new Date().toISOString(),
              days
            },
            pagination: {
              currentPage: validPage,
              totalPages: 0,
              totalRecords: 0,
              recordsPerPage: validLimit,
              hasNextPage: false,
              hasPreviousPage: false
            }
          }
        });
      }

      // Process analytics data from all records (for totals)
      let totalNotifications = 0;
      let totalSent = 0;
      let totalFailed = 0;
      let totalClicks = 0;
      let scheduledNotifications = 0;
      let manualNotifications = 0;
      const allNotifications: any[] = [];

      trackingSnapshot.forEach(doc => {
        const data = doc.data();
        totalNotifications++;
        totalSent += data.successCount || 0;
        totalFailed += data.failureCount || 0;
        totalClicks += data.clickCount || 0;

        // Count scheduled vs manual notifications
        if (data.type === 'scheduled_daily') {
          scheduledNotifications++;
        } else {
          manualNotifications++;
        }

        // [2025-06-25] Phase 3 Fix: Enhanced analytics with both sent and clicked user emails
        const clickedUserEmails = data.clickDetails ? data.clickDetails.map((click: any) => click.userEmail).filter(Boolean) : [];
        const targetUserEmails = data.targetUserEmails || []; // Users who received the notification
        
        // [2025-06-28] Fix: Convert Firestore Timestamps in clickDetails to ISO strings
        const processedClickDetails = data.clickDetails ? data.clickDetails.map((click: any) => ({
          ...click,
          clickedAt: click.clickedAt?.toDate ? click.clickedAt.toDate().toISOString() : click.clickedAt
        })) : [];
        
        // Add to all notifications list
        allNotifications.push({
          id: doc.id,
          title: data.title,
          message: data.message?.substring(0, 100) + (data.message?.length > 100 ? '...' : ''),
          type: data.type,
          subType: data.subType, // 'morning' or 'evening' for scheduled notifications
          timezoneGroup: data.timezoneGroup, // 'US_EASTERN', 'US_PACIFIC', etc.
          sentAt: data.sentAt?.toDate ? data.sentAt.toDate().toISOString() : data.sentAt, // Convert Firestore Timestamp
          sentBy: data.sentBy,
          status: data.status,
          targetUserCount: data.targetUserCount,
          successCount: data.successCount || 0,
          failureCount: data.failureCount || 0,
          clickCount: data.clickCount || 0,
          clickRate: data.successCount > 0 ? ((data.clickCount || 0) / data.successCount * 100).toFixed(1) : '0.0',
          clickDetails: processedClickDetails, // [2025-06-28] Use processed click details with converted timestamps
          userEmails: clickedUserEmails, // Users who clicked (for backward compatibility)
          clickedUserEmails: clickedUserEmails, // Users who clicked the notification
          targetUserEmails: targetUserEmails, // All users who received the notification
          hasEmailData: targetUserEmails.length > 0 || clickedUserEmails.length > 0 // [2025-06-25] Phase 3 Fix: Indicator for analytics display
        });
      });

      // Apply pagination to get the notifications for the current page
      const offset = (validPage - 1) * validLimit;
      const paginatedNotifications = allNotifications.slice(offset, offset + validLimit);

      // Calculate overall click rate
      const averageClickRate = totalSent > 0 ? (totalClicks / totalSent * 100) : 0;

      // Get additional stats
      const completedNotifications = allNotifications.filter((n: any) => n.status === 'completed').length;
      const failedNotifications = allNotifications.filter((n: any) => n.status === 'failed').length;

      // Calculate pagination metadata
      const hasNextPage = validPage < totalPages;
      const hasPreviousPage = validPage > 1;

      const analytics = {
        totalNotifications,
        completedNotifications,
        failedNotifications,
        totalSent,
        totalFailed,
        totalClicks,
        averageClickRate: parseFloat(averageClickRate.toFixed(2)),
        successRate: totalNotifications > 0 ? parseFloat(((completedNotifications / totalNotifications) * 100).toFixed(1)) : 0,
        scheduledNotifications,
        manualNotifications,
        recentNotifications: paginatedNotifications, // Return paginated results
        dateRange: {
          startDate: startDate.toISOString(),
          endDate: new Date().toISOString(),
          days
        },
        pagination: {
          currentPage: validPage,
          totalPages,
          totalRecords,
          recordsPerPage: validLimit,
          hasNextPage,
          hasPreviousPage
        }
      };

      logger.info('Notification analytics retrieved', {
        context: 'NOTIFICATION_ANALYTICS',
        adminUserId: userId,
        totalNotifications,
        totalSent,
        totalClicks,
        averageClickRate: analytics.averageClickRate
      });

      return NextResponse.json({
        success: true,
        analytics
      });

    } catch (queryError) {
      logger.error('Failed to fetch notification analytics', queryError as Error, {
        context: 'NOTIFICATION_ANALYTICS',
        adminUserId: userId,
        error: queryError
      });
      
      // Return empty analytics instead of failing completely
      const defaultAnalytics = {
        totalNotifications: 0,
        completedNotifications: 0,
        failedNotifications: 0,
        totalSent: 0,
        totalFailed: 0,
        totalClicks: 0,
        averageClickRate: 0,
        successRate: 0,
        scheduledNotifications: 0,
        manualNotifications: 0,
        recentNotifications: [],
        dateRange: {
          startDate: startDate.toISOString(),
          endDate: new Date().toISOString(),
          days
        },
        pagination: {
          currentPage: validPage,
          totalPages: 0,
          totalRecords: 0,
          recordsPerPage: validLimit,
          hasNextPage: false,
          hasPreviousPage: false
        }
      };
      
      return NextResponse.json({
        success: true,
        analytics: defaultAnalytics,
        warning: 'Analytics data may be incomplete due to database issues'
      });
    }

  } catch (error) {
    logger.error('Error in notification analytics API', error as Error, { 
      context: 'NOTIFICATION_ANALYTICS' 
    });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 