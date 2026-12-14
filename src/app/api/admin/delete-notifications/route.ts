import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import logger from '@/utils/logger';

const { auth: adminAuth, db } = firebaseAdmin;

export async function DELETE(request: NextRequest) {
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
      logger.error('Invalid Firebase token', error as Error, { context: 'DELETE_NOTIFICATIONS' });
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
      logger.warn('Non-admin user attempted to delete notifications', { 
        context: 'DELETE_NOTIFICATIONS', 
        userId 
      });
      return NextResponse.json(
        { success: false, error: 'Admin access required' },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { notificationIds } = body;

    // Validate notification IDs
    if (!notificationIds || !Array.isArray(notificationIds) || notificationIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Valid notification IDs array required' },
        { status: 400 }
      );
    }

    // Limit the number of notifications that can be deleted at once
    const maxDeletions = 50;
    if (notificationIds.length > maxDeletions) {
      return NextResponse.json(
        { success: false, error: `Cannot delete more than ${maxDeletions} notifications at once` },
        { status: 400 }
      );
    }

    // Validate that all IDs are strings
    const validIds = notificationIds.filter(id => 
      typeof id === 'string' && id.trim().length > 0
    );

    if (validIds.length !== notificationIds.length) {
      return NextResponse.json(
        { success: false, error: 'All notification IDs must be valid strings' },
        { status: 400 }
      );
    }

    logger.info('Starting notification deletion', {
      context: 'DELETE_NOTIFICATIONS',
      adminUserId: userId,
      requestedDeletions: validIds.length,
      notificationIds: validIds
    });

    let deletedCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    // Delete notifications in batches using Firestore batch operations
    const batchSize = 10; // Firestore batch limit is 500, but we'll use smaller batches for better error handling
    
    for (let i = 0; i < validIds.length; i += batchSize) {
      const batch = db.batch();
      const batchIds = validIds.slice(i, i + batchSize);
      
      // Check if notifications exist before attempting to delete
      const existingDocs = await Promise.all(
        batchIds.map(id => db.collection('notificationTracking').doc(id).get())
      );
      
      existingDocs.forEach((doc, index) => {
        if (doc.exists) {
          batch.delete(doc.ref);
        } else {
          skippedCount++;
          logger.warn('Notification not found for deletion', {
            context: 'DELETE_NOTIFICATIONS',
            notificationId: batchIds[index]
          });
        }
      });
      
      try {
        await batch.commit();
        const batchDeletedCount = existingDocs.filter(doc => doc.exists).length;
        deletedCount += batchDeletedCount;
        
        logger.info('Batch deletion completed', {
          context: 'DELETE_NOTIFICATIONS',
          batchSize: batchIds.length,
          deletedInBatch: batchDeletedCount,
          totalDeleted: deletedCount
        });
      } catch (batchError) {
        const errorMessage = `Failed to delete batch ${Math.floor(i / batchSize) + 1}`;
        errors.push(errorMessage);
        logger.error('Batch deletion failed', batchError as Error, {
          context: 'DELETE_NOTIFICATIONS',
          batchIds,
          batchIndex: Math.floor(i / batchSize)
        });
      }
    }

    // Log final results
    logger.info('Notification deletion completed', {
      context: 'DELETE_NOTIFICATIONS',
      adminUserId: userId,
      totalRequested: validIds.length,
      deletedCount,
      skippedCount,
      errorCount: errors.length
    });

    // Return results
    const response: any = {
      success: true,
      deletedCount,
      skippedCount,
      totalRequested: validIds.length,
      message: `Deleted ${deletedCount} notification${deletedCount !== 1 ? 's' : ''}${skippedCount > 0 ? `, skipped ${skippedCount} (not found)` : ''}${errors.length > 0 ? `, ${errors.length} errors occurred` : ''}`
    };

    if (errors.length > 0) {
      response.errors = errors;
    }

    return NextResponse.json(response);

  } catch (error) {
    logger.error('Error in delete notifications API', error as Error, { 
      context: 'DELETE_NOTIFICATIONS' 
    });
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 