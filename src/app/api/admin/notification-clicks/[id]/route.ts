import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import logger from '@/utils/logger';

const { auth: adminAuth, db } = firebaseAdmin;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
      logger.error('Invalid Firebase token', error as Error, { context: 'NOTIFICATION_CLICKS' });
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
      logger.warn('Non-admin user attempted to access notification clicks', { 
        context: 'NOTIFICATION_CLICKS', 
        userId 
      });
      return NextResponse.json(
        { success: false, error: 'Admin access required' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const notificationId = resolvedParams.id;

    logger.info('Fetching notification click details', {
      context: 'NOTIFICATION_CLICKS',
      adminUserId: userId,
      notificationId
    });

    try {
      // Get notification tracking record
      const trackingDoc = await db.collection('notificationTracking').doc(notificationId).get();

      if (!trackingDoc.exists) {
        return NextResponse.json(
          { success: false, error: 'Notification not found' },
          { status: 404 }
        );
      }

      const data = trackingDoc.data();
      const clickDetails = data?.clickDetails || [];

      // Format click details for response
      const formattedClicks = clickDetails.map((click: any) => ({
        userId: click.userId,
        userEmail: click.userEmail,
        clickedAt: click.clickedAt?.toDate ? click.clickedAt.toDate().toISOString() : click.clickedAt,
        userAgent: click.userAgent,
        referer: click.referer
      }));

      // Get unique users who clicked
      const uniqueUserEmails = clickDetails.map((click: any) => click.userEmail).filter(Boolean);
      const uniqueUsers = Array.from(new Set(uniqueUserEmails));

      const response = {
        success: true,
        notificationId,
        notificationTitle: data?.title,
        notificationMessage: data?.message,
        sentAt: data?.sentAt?.toDate ? data?.sentAt.toDate().toISOString() : data?.sentAt,
        totalClicks: clickDetails.length,
        uniqueUsers: uniqueUsers.length,
        clickDetails: formattedClicks,
        userEmails: uniqueUsers
      };

      logger.info('Notification click details retrieved', {
        context: 'NOTIFICATION_CLICKS',
        adminUserId: userId,
        notificationId,
        totalClicks: clickDetails.length,
        uniqueUsers: uniqueUsers.length
      });

      return NextResponse.json(response);

    } catch (queryError) {
      logger.error('Failed to fetch notification click details', queryError as Error, {
        context: 'NOTIFICATION_CLICKS',
        adminUserId: userId,
        notificationId
      });
      
      return NextResponse.json(
        { success: false, error: 'Failed to fetch click details' },
        { status: 500 }
      );
    }

  } catch (error) {
    logger.error('Error in notification clicks API', error as Error, { 
      context: 'NOTIFICATION_CLICKS' 
    });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 