export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getFirestore } from 'firebase-admin/firestore';
import Stripe from 'stripe';
import firebaseAdmin from '@/lib/firebase-admin';
import { getStripeSecretKey, getStripeWebhookSecret, logStripeConfiguration } from '@/utils/stripe-helpers';

// Initialize Stripe with environment-specific secret key
const stripe = new Stripe(getStripeSecretKey(), {
  apiVersion: '2025-04-30.basil' as any,
});

// Webhook secret for verifying the event - use environment-specific secret
const webhookSecret = getStripeWebhookSecret();

// Vercel automation bypass secret
const VERCEL_BYPASS_SECRET = process.env.VERCEL_AUTOMATION_BYPASS_SECRET || '';

// [2025-05-18] Added enhanced debugging for webhook issues
const environment = process.env.NEXT_PUBLIC_APP_ENV || 'local';
console.log('[2025-05-18] WEBHOOK DEBUG: Environment:', environment);
console.log('[2025-05-18] WEBHOOK DEBUG: Current webhook secret format:',
  webhookSecret ? `starts with ${webhookSecret.substring(0, 6)}... (length: ${webhookSecret.length})` : 'NOT SET');
console.log('[2025-05-18] WEBHOOK DEBUG: STRIPE_WEBHOOK_SECRET_DEV:', 
  process.env.STRIPE_WEBHOOK_SECRET_DEV ? 'is set' : 'not set');
console.log('[2025-05-18] WEBHOOK DEBUG: STRIPE_WEBHOOK_SECRET:', 
  process.env.STRIPE_WEBHOOK_SECRET ? 'is set' : 'not set');
console.log('[2025-05-18] WEBHOOK DEBUG: VERCEL_AUTOMATION_BYPASS_SECRET:', 
  VERCEL_BYPASS_SECRET ? 'is set' : 'not set');
console.log('[2025-05-18] WEBHOOK DEBUG: All env vars:', Object.keys(process.env)
  .filter(key => key.includes('STRIPE') || key.includes('VERCEL_AUTOMATION'))
  .map(key => `${key}: ${key.includes('SECRET') ? 'hidden' : 'visible'}`));

// Log configuration for debugging
logStripeConfiguration();

console.log('Webhook route initialized. Webhook secret length:', 
  webhookSecret ? webhookSecret.substring(0, 5) + '...' : 'NOT SET');

export async function POST(request: NextRequest) {
  // [2025-05-18] Log all request details
  console.log('[2025-05-18] WEBHOOK REQUEST DEBUG:');
  console.log('- URL:', request.url);
  console.log('- Method:', request.method);
  
  // Fix for TypeScript issue with headers iteration
  const headerEntries: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    if (!key.includes('authorization') && !key.includes('cookie')) {
      headerEntries[key] = value;
    }
  });
  console.log('- Headers:', headerEntries);
  
  // Check for Vercel protection bypass header or query parameter
  const bypassHeader = request.headers.get('x-vercel-protection-bypass');
  const url = new URL(request.url);
  const bypassQuery = url.searchParams.get('x-vercel-protection-bypass');
  
  // Log if bypass is present
  console.log('- Protection bypass header present:', !!bypassHeader);
  console.log('- Protection bypass query present:', !!bypassQuery);
  
  // Verify protection bypass if required (in dev environment)
  if (environment === 'dev') {
    const bypassValue = bypassHeader || bypassQuery;
    const bypassValid = VERCEL_BYPASS_SECRET && bypassValue === VERCEL_BYPASS_SECRET;
    
    console.log('- Protection bypass validation:', bypassValid ? 'valid' : 'invalid/missing');
    
    // For debugging only - in production we wouldn't log these details
    if (!bypassValid && VERCEL_BYPASS_SECRET) {
      console.log('- Expected bypass:', VERCEL_BYPASS_SECRET.substring(0, 3) + '...');
      console.log('- Received bypass:', bypassValue ? bypassValue.substring(0, 3) + '...' : 'none');
    }
  }
  
  let db;
  
  try {
    // Get the signature from the headers
    const signature = request.headers.get('stripe-signature') as string;
    
    if (!signature) {
      console.error('[2025-05-18] No Stripe signature in webhook request headers');
      return NextResponse.json({ error: 'No signature provided' }, { status: 400 });
    }

    // Log the signature (first few chars for debugging)
    console.log('[2025-05-18] Received webhook with signature:', signature.substring(0, 10) + '...');
    
    // Also log the secret we're using (first few chars for debugging)
    console.log('[2025-05-18] Using webhook secret starting with:', webhookSecret.substring(0, 5) + '...');

    // Get the raw body
    const body = await request.text();
    
    // Log a snippet of the body for debugging
    console.log('[2025-05-18] Webhook body snippet:', body.substring(0, 100) + '...');
    console.log('[2025-05-18] Webhook body length:', body.length);
    
    // [2025-05-18] Try to parse the body as JSON for better debugging
    try {
      const jsonBody = JSON.parse(body);
      console.log('[2025-05-18] Webhook event type from body:', jsonBody.type);
      console.log('[2025-05-18] Webhook event ID from body:', jsonBody.id);
    } catch (e) {
      console.error('[2025-05-18] Failed to parse webhook body as JSON, it may not be valid JSON:', e);
      console.log('[2025-05-18] First 200 chars of body:', body.substring(0, 200));
      
      // If body starts with <!DOCTYPE html>, it's likely HTML instead of JSON
      if (body.trim().startsWith('<!DOCTYPE html>') || body.trim().startsWith('<html>')) {
        console.error('[2025-05-18] Received HTML instead of JSON - this suggests a routing or middleware issue');
        return NextResponse.json({ error: 'Received HTML instead of expected JSON' }, { status: 400 });
      }
    }
    
    // Verify and construct the event
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      console.log('Webhook event successfully constructed, type:', event.type);
    } catch (err) {
      console.error('[2025-05-18] Webhook signature verification failed:', err);
      // Log more details for debugging
      if (err instanceof Error) {
        console.error('[2025-05-18] Verification error message:', err.message);
        console.error('[2025-05-18] Verification error stack:', err.stack);
        
        // Check for specific error messages to provide better diagnostics
        if (err.message.includes('No signatures found')) {
          console.error('[2025-05-18] This typically means the signature header is missing or malformed');
        } else if (err.message.includes('signature/timestamp')) {
          console.error('[2025-05-18] This typically means the webhook secret is incorrect');
        }
      }
      
      // Return more detailed error information
      return NextResponse.json({ 
        error: 'Invalid signature', 
        message: err instanceof Error ? err.message : 'Unknown error',
        environment,
        secretFormat: webhookSecret ? `starts with ${webhookSecret.substring(0, 6)}...` : 'NOT SET' 
      }, { status: 400 });
    }

    // Try to get Firestore instance with error handling
    try {
      console.log('Getting Firestore instance for webhook processing');
      db = getFirestore();
    } catch (firebaseError) {
      console.error('Error getting Firestore instance:', firebaseError);
      // Instead of failing, we'll acknowledge the webhook to Stripe
      // but log that we couldn't process it due to database issues
      console.warn('Webhook received but cannot process due to database connection issues. Stripe will not retry.');
      return NextResponse.json({ 
        received: true, 
        warning: 'Event received but not processed due to database connection issues'
      });
    }

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id;
        
        if (!userId) {
          console.error('No user ID in session metadata');
          return NextResponse.json({ error: 'No user ID found' }, { status: 400 });
        }

        console.log(`Processing checkout.session.completed for user ${userId}`);
        
        try {
          // Fetch the subscription to get additional details including period end
          let subscriptionPeriodEnd = null;
          const subscriptionId = session.subscription as string;
          
          if (subscriptionId) {
            try {
              const subscription = await stripe.subscriptions.retrieve(subscriptionId);
              console.log('Retrieved subscription details for period end:', subscription.id);
              // Use type assertion to access current_period_end
              const periodEnd = (subscription as any).current_period_end;
              if (periodEnd) {
                subscriptionPeriodEnd = new Date(periodEnd * 1000).toISOString();
                console.log(`Setting subscriptionPeriodEnd to: ${subscriptionPeriodEnd}`);
              }
            } catch (subErr) {
              console.error('Error retrieving subscription details:', subErr);
              // Continue with update even without period end
            }
          }
          
          // Update the user's subscription status
          const updateData: Record<string, any> = {
            subscriptionStatus: 'active',
            subscriptionId: subscriptionId,
            subscriptionCreatedAt: new Date().toISOString(),
            subscriptionUpdatedAt: new Date().toISOString(),
          };
          
          // Only add period end if we were able to retrieve it
          if (subscriptionPeriodEnd) {
            updateData.subscriptionPeriodEnd = subscriptionPeriodEnd;
          }
          
          await firebaseAdmin.db.collection('users').doc(userId).update(updateData);

          console.log(`User ${userId} subscription activated via checkout`, updateData);
        } catch (err) {
          console.error(`Failed to update user ${userId} after checkout:`, err);
          // We don't return an error response here to avoid Stripe retrying
          // Let's still return 200 so Stripe knows we received the event
        }
        break;
      }
      
      case 'customer.subscription.created': {
        const subscription = event.data.object as Stripe.Subscription;
        console.log('Subscription created:', subscription.id);
        
        // Try to get the customer ID
        const customerId = subscription.customer as string;
        
        if (!customerId) {
          console.error('No customer ID in subscription');
          break;
        }
        
        try {
          // Get customer from Stripe to find metadata with user ID
          const customer = await stripe.customers.retrieve(customerId);
          console.log('Customer retrieved:', customer.id);
          
          // If customer is deleted, we can't process this
          if (customer.deleted) {
            console.error('Customer has been deleted');
            break;
          }
          
          // Look for user ID in metadata
          const userId = customer.metadata?.userId || '';
          
          if (!userId) {
            // Try to find by email
            if (customer.email) {
              console.log(`Looking for user with email: ${customer.email}`);
              const usersSnapshot = await firebaseAdmin.db.collection('users')
                .where('email', '==', customer.email)
                .limit(1)
                .get();
                
              if (!usersSnapshot.empty) {
                const userId = usersSnapshot.docs[0].id;
                console.log(`Found user by email: ${userId}`);
                
                // Update user record with subscription data
                await firebaseAdmin.db.collection('users').doc(userId).update({
                  subscriptionStatus: subscription.status,
                  subscriptionId: subscription.id,
                  customerId: customerId,
                  subscriptionCreatedAt: new Date().toISOString(),
                  subscriptionUpdatedAt: new Date().toISOString(),
                  subscriptionPeriodEnd: new Date((subscription as any).current_period_end * 1000).toISOString(),
                });
                
                console.log(`User ${userId} subscription created and linked`);
              } else {
                console.error(`No user found with email: ${customer.email}`);
              }
            } else {
              console.error('No user ID in customer metadata and no email to search with');
            }
          } else {
            console.log(`Updating user ${userId} with subscription data`);
            
            // Update user record with subscription data
            await firebaseAdmin.db.collection('users').doc(userId).update({
              subscriptionStatus: subscription.status,
              subscriptionId: subscription.id,
              customerId: customerId,
              subscriptionCreatedAt: new Date().toISOString(),
              subscriptionUpdatedAt: new Date().toISOString(),
              subscriptionPeriodEnd: new Date((subscription as any).current_period_end * 1000).toISOString(),
            });
            
            console.log(`User ${userId} subscription created and updated`);
          }
        } catch (err) {
          console.error('Error processing subscription creation:', err);
        }
        break;
      }
      
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        console.log('Processing subscription update:', subscription.id);
        console.log('Subscription status:', subscription.status);
        console.log('Cancel at period end?', subscription.cancel_at_period_end);
        console.log('Current period end:', new Date((subscription as any).current_period_end * 1000).toISOString());
        
        // Log the previous attributes if available
        if (event.data.previous_attributes) {
          console.log('Previous attributes:', JSON.stringify(event.data.previous_attributes));
        }
        
        try {
          const userId = await getUserIdFromSubscription(subscription.id);
          
          if (!userId) {
            console.error('Could not find user for subscription:', subscription.id);
            // Don't return error, just break from case to avoid 500 error
            break;
          }

          // Get current user data to see what's changing
          const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
          if (userDoc.exists) {
            const userData = userDoc.data();
            console.log('Current user data:', {
              subscriptionStatus: userData?.subscriptionStatus,
              cancelAtPeriodEnd: userData?.cancelAtPeriodEnd,
              subscriptionPeriodEnd: userData?.subscriptionPeriodEnd
            });
          }

          // Check if the subscription is set to cancel at period end
          const updateData: Record<string, any> = {
            subscriptionStatus: subscription.status,
            subscriptionPeriodEnd: new Date((subscription as any).current_period_end * 1000).toISOString(),
            subscriptionUpdatedAt: new Date().toISOString(),
            cancelAtPeriodEnd: subscription.cancel_at_period_end
          };

          // If cancel_at_period_end is set to true, record cancellation date
          if (subscription.cancel_at_period_end) {
            updateData.subscriptionCanceledAt = new Date().toISOString();
            console.log(`User ${userId} subscription marked for cancellation at period end`);
          }

          await firebaseAdmin.db.collection('users').doc(userId).update(updateData);

          console.log(`User ${userId} subscription updated:`, updateData);
        } catch (err) {
          console.error('Error processing subscription update:', err);
          // Don't return error response, continue processing other events
        }
        break;
      }
      
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = await getUserIdFromSubscription(subscription.id);
        
        if (!userId) {
          console.error('Could not find user for subscription:', subscription.id);
          return NextResponse.json({ error: 'User not found' }, { status: 400 });
        }

        // Update the user's subscription status to canceled
        // Include the current_period_end as subscriptionPeriodEnd to show when access ends
        await firebaseAdmin.db.collection('users').doc(userId).update({
          subscriptionStatus: 'canceled',
          subscriptionCanceledAt: new Date().toISOString(),
          subscriptionPeriodEnd: new Date((subscription as any).current_period_end * 1000).toISOString(),
          subscriptionUpdatedAt: new Date().toISOString(),
        });

        console.log(`User ${userId} subscription canceled, access until ${new Date((subscription as any).current_period_end * 1000).toISOString()}`);
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Error handling webhook:', error);
    
    // Log additional debug information
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    
    // Log the event type and ID if available
    try {
      if (request.body) {
        const body = await request.clone().text();
        try {
          const parsedBody = JSON.parse(body);
          console.error('Event details:', {
            type: parsedBody.type,
            id: parsedBody.id,
            object: parsedBody.object,
            api_version: parsedBody.api_version
          });
          
          // Log additional details about subscription data if available
          if (parsedBody.data?.object?.id) {
            console.error('Event data object:', {
              id: parsedBody.data.object.id,
              object: parsedBody.data.object.object,
              status: parsedBody.data.object.status,
              cancel_at_period_end: parsedBody.data.object.cancel_at_period_end
            });
          }
        } catch (parseErr) {
          console.error('Error parsing request body:', parseErr);
          console.error('Raw body (truncated):', body.substring(0, 500));
        }
      }
    } catch (err) {
      console.error('Error accessing request body:', err);
    }
    
    // For Firebase initialization errors, we should still acknowledge the webhook
    if (error instanceof Error && 
       (error.message.includes('Firebase') || error.message.includes('firestore'))) {
      console.warn('Acknowledging webhook despite Firebase error to prevent retries');
      return NextResponse.json({ 
        received: true, 
        warning: 'Event received but not processed due to database errors'
      });
    }
    
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}

// Helper function to find the user ID from a subscription ID
async function getUserIdFromSubscription(subscriptionId: string): Promise<string | null> {
  try {
    const db = getFirestore();
    console.log(`Looking for user with subscriptionId: ${subscriptionId}`);
    
    // Try to find by subscription ID first
    const subSnapshot = await firebaseAdmin.db.collection('users')
      .where('subscriptionId', '==', subscriptionId)
      .limit(1)
      .get();
    
    if (!subSnapshot.empty) {
      const userId = subSnapshot.docs[0].id;
      console.log(`Found user by subscriptionId: ${userId}`);
      return userId;
    }
    
    // If we didn't find by subscription ID, try to get the customer ID from Stripe
    console.log('Subscription not found in users, retrieving from Stripe');
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const customerId = subscription.customer as string;
    
    if (customerId) {
      console.log(`Looking for user with customerId: ${customerId}`);
      const customerSnapshot = await firebaseAdmin.db.collection('users')
        .where('customerId', '==', customerId)
        .limit(1)
        .get();
      
      if (!customerSnapshot.empty) {
        const userId = customerSnapshot.docs[0].id;
        console.log(`Found user by customerId: ${userId}`);
        
        // Update the user with the subscription ID for future lookups
        await firebaseAdmin.db.collection('users').doc(userId).update({
          subscriptionId: subscriptionId
        });
        
        return userId;
      }
      
      // If we still can't find by customer ID, try to get the customer's email
      console.log('No user found with customerId, trying email lookup');
      const customer = await stripe.customers.retrieve(customerId);
      
      if (customer.deleted) {
        console.log('Customer has been deleted');
        return null;
      }
      
      if (customer.email) {
        console.log(`Looking for user with email: ${customer.email}`);
        const emailSnapshot = await firebaseAdmin.db.collection('users')
          .where('email', '==', customer.email)
          .limit(1)
          .get();
        
        if (!emailSnapshot.empty) {
          const userId = emailSnapshot.docs[0].id;
          console.log(`Found user by email: ${userId}`);
          
          // Update the user with the subscription and customer IDs
          await firebaseAdmin.db.collection('users').doc(userId).update({
            subscriptionId: subscriptionId,
            customerId: customerId
          });
          
          return userId;
        }
      }
    }
    
    console.log('No user found for subscription after all attempts');
    return null;
  } catch (err) {
    console.error('Error retrieving subscription from Stripe:', err);
    return null;
  }
} 