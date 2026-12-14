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

// [2024-06-09] Updated to use direct instance pattern per .cursorrules and .vercelbuild428
export async function GET(request: NextRequest) {
  try {
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      console.error('Verify session: No authorization token provided');
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    
    try {
      // Verify the token and get the user
      const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
      const userId = decodedToken.uid;
      const userEmail = decodedToken.email;
      
      if (!userId || !userEmail) {
        console.error('Verify session: User authentication failed - missing ID or email');
        return NextResponse.json({ error: 'User authentication failed' }, { status: 401 });
      }
      
      // Get the session ID from the query parameters
      const url = new URL(request.url);
      const sessionId = url.searchParams.get('session_id');
      
      if (!sessionId) {
        console.error('Verify session: No session ID provided in URL');
        return NextResponse.json({ error: 'No session ID provided' }, { status: 400 });
      }
      
      console.log(`Verifying session ${sessionId} for user ${userId}`);
      
      try {
        // Retrieve the checkout session from Stripe
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        
        console.log(`Session retrieved: status=${session.payment_status}, client_ref=${session.client_reference_id}, subscription=${session.subscription}`);
        
        // Verify that this session belongs to the authenticated user
        if (session.client_reference_id !== userId && session.metadata?.userId !== userId) {
          // Check if the customer email matches the user's email as a fallback
          if (session.customer_email !== userEmail) {
            console.error(`Session ${sessionId} doesn't belong to user ${userId}`);
            return NextResponse.json({ error: 'Session does not belong to this user' }, { status: 403 });
          }
        }
        
        // Check if the session was paid
        if (session.payment_status !== 'paid') {
          console.error(`Session ${sessionId} is not paid, status: ${session.payment_status}`);
          return NextResponse.json({ error: 'Payment not completed' }, { status: 400 });
        }
        
        // Get the subscription ID from the session
        const subscriptionId = session.subscription as string;
        if (!subscriptionId) {
          console.error(`No subscription ID found in session ${sessionId}`);
          return NextResponse.json({ error: 'No subscription found in this session' }, { status: 400 });
        }
        
        try {
          // Retrieve the subscription from Stripe
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          
          // Get the customer ID from the subscription
          const customerId = subscription.customer as string;
          
          try {
            // Update the user's subscription status in Firebase
            console.log(`Updating user ${userId} with subscription data from session ${sessionId}`);
            await firebaseAdmin.db.collection('users').doc(userId).update({
              subscriptionStatus: subscription.status,
              subscriptionId: subscriptionId,
              customerId: customerId,
              subscriptionCreatedAt: new Date().toISOString(),
              subscriptionUpdatedAt: new Date().toISOString(),
              subscriptionPeriodEnd: new Date((subscription as any).current_period_end * 1000).toISOString(),
            });
            
            console.log(`Successfully updated subscription for user ${userId} from session ${sessionId}`);
            
            return NextResponse.json({ 
              success: true,
              subscriptionStatus: subscription.status,
              subscriptionId: subscriptionId
            });
          } catch (firebaseError) {
            console.error('Error updating user in Firebase:', firebaseError);
            return NextResponse.json({ error: 'Failed to update subscription in database' }, { status: 500 });
          }
        } catch (subscriptionError) {
          console.error('Error retrieving subscription from Stripe:', subscriptionError);
          return NextResponse.json({ error: 'Failed to retrieve subscription details' }, { status: 500 });
        }
      } catch (sessionError) {
        console.error('Error retrieving checkout session from Stripe:', sessionError);
        return NextResponse.json({ error: 'Failed to retrieve session details' }, { status: 500 });
      }
    } catch (authError) {
      console.error('Error verifying authentication token:', authError);
      return NextResponse.json({ error: 'Authentication failed' }, { status: 401 });
    }
  } catch (error) {
    console.error('Error verifying checkout session:', error);
    return NextResponse.json(
      { error: 'Failed to verify checkout session' },
      { status: 500 }
    );
  }
} 