/**
 * [2025-05-18] PUBLIC Stripe webhook endpoint using Pages Router API
 * This file is placed in /pages/api which uses the older API Routes pattern
 * that may bypass some of the newer authentication middleware
 */

import { NextApiRequest, NextApiResponse } from 'next';
import { buffer } from 'micro';
import Stripe from 'stripe';
import firebaseAdmin from '@/lib/firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { getStripeSecretKey, getStripeWebhookSecret } from '@/utils/stripe-helpers';
import logger from '@/utils/logger';

// Disable body parsing, we need the raw body for signature verification
export const config = {
  api: {
    bodyParser: false,
  },
};

// Initialize Stripe with environment-specific secret key
const stripe = new Stripe(getStripeSecretKey(), {
  apiVersion: '2025-03-31.basil',
});

// Get webhook secret
const webhookSecret = getStripeWebhookSecret();

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    logger.warn('[PUBLIC-WEBHOOK] Not a POST request', undefined, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    logger.info('[PUBLIC-WEBHOOK] Processing request', undefined, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
    logger.info('[PUBLIC-WEBHOOK] URL', req.url, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
    logger.info('[PUBLIC-WEBHOOK] Headers', {
      ...req.headers,
      authorization: req.headers.authorization ? '[FILTERED]' : undefined,
      cookie: req.headers.cookie ? '[FILTERED]' : undefined,
    }, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
    
    const signature = req.headers['stripe-signature'] as string;
    
    if (!signature) {
      logger.error('[PUBLIC-WEBHOOK] No Stripe signature found', undefined, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
      return res.status(400).json({ error: 'No Stripe signature' });
    }
    
    logger.info('[PUBLIC-WEBHOOK] Signature found', signature.substring(0, 10) + '...', 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
    
    // Get raw body
    const rawBody = await buffer(req);
    const body = rawBody.toString();
    
    logger.info('[PUBLIC-WEBHOOK] Raw body length', body.length, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
    logger.info('[PUBLIC-WEBHOOK] Body snippet', body.substring(0, 100) + '...', 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
    
    // Verify signature if webhook secret is available
    let event: Stripe.Event;
    
    if (webhookSecret) {
      try {
        event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
        logger.info('[PUBLIC-WEBHOOK] Event verified', event.type, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
      } catch (err: unknown) {
        logger.error('[PUBLIC-WEBHOOK] Signature verification failed', err as Error, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
        return res.status(400).json({ error: 'Invalid signature' });
      }
    } else {
      // If no webhook secret is available, try to parse the body directly
      // This is less secure but useful for debugging
      try {
        const parsed = JSON.parse(body);
        if (typeof parsed === 'object' && parsed && 'type' in parsed) {
          event = parsed as Stripe.Event;
        } else {
          throw new Error('Invalid event object');
        }
        logger.info('[PUBLIC-WEBHOOK] Event parsed (unverified)', event.type, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
      } catch (err: unknown) {
        logger.error('[PUBLIC-WEBHOOK] Failed to parse JSON body', err as Error, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
        return res.status(400).json({ error: 'Invalid JSON' });
      }
    }
    
    // Process the event (simplified for this test endpoint)
    logger.info('[PUBLIC-WEBHOOK] Processing event', event.type, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
    
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.client_reference_id;
      
      if (userId) {
        logger.info('[PUBLIC-WEBHOOK] Updating user subscription status', undefined, 'STRIPE-WEBHOOK', userId, '/pages/api/public/stripe-webhook.ts');
        
        try {
          // Update the user's subscription status
          await firebaseAdmin.db.collection('users').doc(userId).update({
            subscriptionStatus: 'active',
            subscriptionId: session.subscription ?? null,
            subscriptionCreatedAt: new Date().toISOString(),
            subscriptionUpdatedAt: new Date().toISOString(),
          });
          
          logger.info('[PUBLIC-WEBHOOK] User subscription activated', undefined, 'STRIPE-WEBHOOK', userId, '/pages/api/public/stripe-webhook.ts');
        } catch (err: unknown) {
          logger.error('[PUBLIC-WEBHOOK] Error updating user data', err as Error, 'STRIPE-WEBHOOK', userId, '/pages/api/public/stripe-webhook.ts');
        }
      }
    }
    
    // Return success
    return res.status(200).json({ received: true });
  } catch (err: unknown) {
    logger.error('[PUBLIC-WEBHOOK] Error handling webhook', err as Error, 'STRIPE-WEBHOOK', undefined, '/pages/api/public/stripe-webhook.ts');
    return res.status(500).json({ error: 'Internal server error' });
  }
} 