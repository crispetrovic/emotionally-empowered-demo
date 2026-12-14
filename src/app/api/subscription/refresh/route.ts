export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import Stripe from 'stripe';
import { getStripeSecretKey } from '@/utils/stripe-helpers';

// Initialize Stripe with environment-specific secret key
const stripe = new Stripe(getStripeSecretKey(), {
  apiVersion: '2025-04-30.basil' as any,
});

// Helper function to safely convert timestamp to ISO string
function safeTimestampToISOString(timestamp: number | undefined | null): string {
  if (!timestamp) return new Date().toISOString();
  
  try {
    // Make sure it's a number
    const numericalTimestamp = Number(timestamp);
    
    // Check if it's a valid timestamp
    if (isNaN(numericalTimestamp) || numericalTimestamp <= 0) {
      console.warn('Invalid timestamp value:', timestamp);
      return new Date().toISOString();
    }
    
    // Convert to milliseconds if it's in seconds (Unix timestamp)
    const milliseconds = numericalTimestamp < 1000000000000 
      ? numericalTimestamp * 1000  // Convert seconds to milliseconds
      : numericalTimestamp;        // Already in milliseconds
      
    const date = new Date(milliseconds);
    
    // Verify the date is valid
    if (isNaN(date.getTime())) {
      console.warn('Invalid date created from timestamp:', timestamp);
      return new Date().toISOString();
    }
    
    return date.toISOString();
  } catch (error) {
    console.error('Error converting timestamp to ISO string:', error, 'Original value:', timestamp);
    return new Date().toISOString();
  }
}

export async function GET(request: NextRequest) {
  try {
    let userId: string | undefined;
    
    // Try to get user ID from authorization header first
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split('Bearer ')[1];
      try {
        // Verify the token and get the user
        const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
        userId = decodedToken.uid;
        console.log('User authenticated via ID token:', userId);
      } catch (error) {
        console.error('Error verifying ID token:', error);
        // Continue to try session cookie if ID token fails
      }
    }
    
    // If we don't have a userId yet, try the session cookie
    if (!userId) {
      // Get the session cookie
      const sessionCookie = request.cookies.get('__session')?.value;
      
      if (!sessionCookie) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }

      // Verify the session cookie and get the user
      try {
        const decodedClaim = await firebaseAdmin.auth.verifySessionCookie(sessionCookie);
        userId = decodedClaim.uid;
        console.log('User authenticated via session cookie:', userId);
      } catch (error) {
        console.error('Error verifying session cookie:', error);
        return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
      }
    }
    
    // At this point userId should be set, but let's make sure
    if (!userId) {
      return NextResponse.json({ error: 'Authentication failed' }, { status: 401 });
    }
    
    console.log('Refreshing subscription status for user:', userId);

    // Get the user document
    const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userData = userDoc.data();
    console.log('User data:', userData);

    // If user has a subscription ID, check its status
    if (userData?.subscriptionId) {
      try {
        console.log('Retrieving subscription from Stripe:', userData.subscriptionId);
        
        // Validate the subscription ID format before making the call
        if (!userData.subscriptionId.startsWith('sub_')) {
          console.error('Invalid subscription ID format:', userData.subscriptionId);
          
          // Update the user record to reflect the invalid subscription
          await firebaseAdmin.db.collection('users').doc(userId).update({
            subscriptionStatus: 'inactive',
            subscriptionErrorReason: 'invalid_id_format',
            subscriptionUpdatedAt: new Date().toISOString()
          });
          
          return NextResponse.json({ 
            success: false,
            subscriptionStatus: 'inactive',
            error: 'Invalid subscription ID format'
          });
        }
        
        const subscription = await stripe.subscriptions.retrieve(userData.subscriptionId);
        console.log('Retrieved subscription from Stripe:', subscription.id, 'status:', subscription.status);
        
        // Safely get the period end timestamp
        const periodEndTimestamp = (subscription as any).current_period_end;
        const periodEndIsoString = safeTimestampToISOString(periodEndTimestamp);
        
        console.log(
          'Period end details:', 
          'Original timestamp:', periodEndTimestamp,
          'Converted ISO:', periodEndIsoString
        );
        
        // Update the user's subscription status
        await firebaseAdmin.db.collection('users').doc(userId).update({
          subscriptionStatus: subscription.status,
          subscriptionPeriodEnd: periodEndIsoString,
          subscriptionUpdatedAt: new Date().toISOString(),
          cancelAtPeriodEnd: subscription.cancel_at_period_end || false,
          subscriptionErrorReason: null // Clear any previous errors
        });
        
        console.log('Updated subscription status to:', subscription.status, 'cancelAtPeriodEnd:', subscription.cancel_at_period_end || false);
        return NextResponse.json({ 
          success: true,
          subscriptionStatus: subscription.status,
          subscriptionPeriodEnd: periodEndIsoString,
        });
      } catch (err: any) {
        console.error('Error retrieving subscription:', err);
        
        // Handle different types of Stripe errors
        let errorReason = 'unknown_error';
        let errorStatus = 'inactive';
        
        if (err.type === 'StripeInvalidRequestError') {
          if (err.code === 'resource_missing') {
            errorReason = 'subscription_not_found';
            console.error('Subscription not found in Stripe:', userData.subscriptionId);
          } else {
            errorReason = `stripe_invalid_request_${err.code || 'unknown'}`;
          }
        } else if (err.type === 'StripeAPIError') {
          errorReason = 'stripe_api_error';
        } else if (err.type === 'StripeAuthenticationError') {
          errorReason = 'stripe_auth_error';
        } else if (err.type === 'StripeRateLimitError') {
          errorReason = 'stripe_rate_limit';
        } else if (err.type === 'StripeConnectionError') {
          errorReason = 'stripe_connection_error';
        }
        
        // Update user record with error information
        try {
          await firebaseAdmin.db.collection('users').doc(userId).update({
            subscriptionStatus: errorStatus,
            subscriptionErrorReason: errorReason,
            subscriptionUpdatedAt: new Date().toISOString()
          });
        } catch (updateErr) {
          console.error('Failed to update user with error information:', updateErr);
        }
        
        return NextResponse.json({ 
          error: 'Failed to retrieve subscription', 
          errorReason,
          message: err.message || 'Unknown error',
          code: err.code,
          type: err.type
        }, { status: 500 });
      }
    } 
    // If user has a customer ID but no subscription ID
    else if (userData?.customerId) {
      try {
        console.log('Looking up subscriptions for customer:', userData.customerId);
        const subscriptions = await stripe.subscriptions.list({
          customer: userData.customerId,
          limit: 1,
          status: 'active',
        });
        
        if (subscriptions.data.length > 0) {
          const subscription = subscriptions.data[0];
          console.log('Found active subscription:', subscription.id);
          
          // Safely get the period end timestamp
          const periodEndTimestamp = (subscription as any).current_period_end;
          const periodEndIsoString = safeTimestampToISOString(periodEndTimestamp);
          
          // Update the user's subscription status
          await firebaseAdmin.db.collection('users').doc(userId).update({
            subscriptionId: subscription.id,
            subscriptionStatus: subscription.status,
            subscriptionPeriodEnd: periodEndIsoString,
            subscriptionUpdatedAt: new Date().toISOString(),
            cancelAtPeriodEnd: subscription.cancel_at_period_end || false
          });
          
          console.log('Updated subscription status to:', subscription.status, 'cancelAtPeriodEnd:', subscription.cancel_at_period_end || false);
          return NextResponse.json({ 
            success: true,
            subscriptionStatus: subscription.status,
            subscriptionPeriodEnd: periodEndIsoString,
          });
        } else {
          console.log('No active subscriptions found for customer');
          await firebaseAdmin.db.collection('users').doc(userId).update({
            subscriptionStatus: 'free',
            subscriptionUpdatedAt: new Date().toISOString(),
            cancelAtPeriodEnd: false
          });
          
          return NextResponse.json({ 
            success: true,
            subscriptionStatus: 'free'
          });
        }
      } catch (err) {
        console.error('Error retrieving customer subscriptions:', err);
        return NextResponse.json({ error: 'Failed to retrieve customer subscriptions' }, { status: 500 });
      }
    } else {
      console.log('User has no subscription or customer ID');
      return NextResponse.json({ 
        success: true,
        subscriptionStatus: 'free'
      });
    }
  } catch (error) {
    console.error('Error refreshing subscription status:', error);
    return NextResponse.json(
      { error: 'Failed to refresh subscription status' },
      { status: 500 }
    );
  }
} 