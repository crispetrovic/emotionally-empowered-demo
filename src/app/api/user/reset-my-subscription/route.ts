import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import Stripe from 'stripe';
import { getStripeSecretKey } from '@/utils/stripe-helpers';

// Initialize Stripe with environment-specific secret key
const stripe = new Stripe(getStripeSecretKey(), {
  apiVersion: '2025-04-30.basil' as any,
});

// Only emails listed in the ADMIN_EMAILS environment variable (comma-separated) can use this endpoint.
// If it is not set, no one is authorized.
const ALLOWED_EMAILS = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export async function POST(request: NextRequest) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify the token and get the user
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedToken.uid;
    const userEmail = decodedToken.email;
    
    if (!userId || !userEmail) {
      return NextResponse.json({ error: 'User authentication failed' }, { status: 401 });
    }
    
    // Check if the user is authorized to reset their subscription
    if (!ALLOWED_EMAILS.includes(userEmail.toLowerCase())) {
      console.log(`User ${userEmail} attempted to reset subscription but is not authorized`);
      return NextResponse.json({ error: 'You are not authorized to perform this action' }, { status: 403 });
    }
    
    console.log(`User ${userEmail} is resetting their own subscription`);
    
    // Get the user document
    const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User document not found' }, { status: 404 });
    }
    
    // Get subscription and customer IDs
    const userData = userDoc.data();
    const subscriptionId = userData?.subscriptionId;
    const customerId = userData?.customerId;
    
    // Cancel the subscription in Stripe if it exists
    if (subscriptionId) {
      try {
        console.log(`Cancelling subscription in Stripe: ${subscriptionId}`);
        await stripe.subscriptions.cancel(subscriptionId);
        console.log('Subscription cancelled successfully');
      } catch (error: any) {
        console.log('Error cancelling subscription (might not exist):', error.message);
        // Continue if the subscription doesn't exist or is already cancelled
      }
    }
    
    // Delete the customer in Stripe if it exists
    if (customerId) {
      try {
        console.log(`Deleting customer in Stripe: ${customerId}`);
        
        // First cancel any active subscriptions
        const subscriptions = await stripe.subscriptions.list({
          customer: customerId,
          status: 'active'
        });
        
        if (subscriptions.data.length > 0) {
          console.log(`Found ${subscriptions.data.length} active subscriptions to cancel`);
          for (const subscription of subscriptions.data) {
            await stripe.subscriptions.cancel(subscription.id);
            console.log(`Cancelled subscription ${subscription.id}`);
          }
        }
        
        await stripe.customers.del(customerId);
        console.log('Customer deleted successfully');
      } catch (error: any) {
        console.log('Error deleting customer (might not exist):', error.message);
        // Continue if the customer doesn't exist
      }
    }
    
    // Reset subscription data in Firebase
    await firebaseAdmin.db.collection('users').doc(userId).update({
      subscriptionStatus: 'free',
      subscriptionId: null,
      customerId: null,
      subscriptionCreatedAt: null,
      subscriptionUpdatedAt: new Date().toISOString(),
      subscriptionCanceledAt: null,
      subscriptionPeriodEnd: null,
      // Reset entry count to 0 for testing
      entryCount: 0
    });
    
    console.log(`Successfully reset subscription data for user ${userId}`);
    
    return NextResponse.json({ 
      success: true, 
      message: 'Your subscription has been reset successfully'
    });
  } catch (error) {
    console.error('Error resetting subscription:', error);
    return NextResponse.json(
      { error: 'Failed to reset subscription' },
      { status: 500 }
    );
  }
} 