export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import Stripe from 'stripe';
import { getStripeSecretKey } from '@/utils/stripe-helpers';

// Initialize Stripe with environment-specific secret key
const stripe = new Stripe(getStripeSecretKey(), {
  apiVersion: '2025-04-30.basil' as any,
});

export async function POST(request: NextRequest) {
  try {
    // Use the standard authentication method
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token) as { isAdmin?: boolean; uid: string; email?: string };
    const adminEmail = decodedToken.email;
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    // Get the request body
    const body = await request.json();
    const { subscriptionId } = body;
    
    if (!subscriptionId) {
      return NextResponse.json({ error: 'Subscription ID is required' }, { status: 400 });
    }
    
    console.log(`Admin ${adminEmail} cancelling subscription: ${subscriptionId}`);
    
    // Cancel the subscription in Stripe
    try {
      const subscription = await stripe.subscriptions.cancel(subscriptionId);
      console.log(`Subscription ${subscriptionId} cancelled successfully`);
      
      return NextResponse.json({ 
        success: true,
        subscription
      });
    } catch (err) {
      console.error('Error cancelling subscription in Stripe:', err);
      
      // If the subscription doesn't exist, that's okay - tell the user it was "cancelled"
      if ((err as any).code === 'resource_missing') {
        return NextResponse.json({ 
          success: true,
          message: 'Subscription not found in Stripe (already cancelled or never existed)'
        });
      }
      
      throw err;
    }
  } catch (error) {
    console.error('Error cancelling subscription:', error);
    return NextResponse.json(
      { error: 'Failed to cancel subscription' },
      { status: 500 }
    );
  }
} 