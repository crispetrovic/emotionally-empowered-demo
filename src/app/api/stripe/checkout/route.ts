import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import Stripe from 'stripe';
import { getStripePriceId, getStripeSecretKey, logStripeConfiguration } from '@/utils/stripe-helpers';

// Initialize Stripe with environment-specific secret key
const stripe = new Stripe(getStripeSecretKey(), {
  apiVersion: '2025-04-30.basil' as any,
});

// Set up the monthly subscription price ID - now dynamically set based on environment
const MONTHLY_SUBSCRIPTION_PRICE_ID = getStripePriceId();

export async function POST(request: NextRequest) {
  try {
    // Log Stripe configuration for debugging
    logStripeConfiguration();
    
    // Validate that we have a price ID
    if (!MONTHLY_SUBSCRIPTION_PRICE_ID) {
      console.error('Checkout API: No Stripe price ID configured for this environment');
      return NextResponse.json(
        { error: 'Payment processing not configured for this environment' }, 
        { status: 500 }
      );
    }
    
    // Try to authenticate with session cookie first
    let userId: string | undefined = undefined;
    let userEmail: string | undefined = undefined;
    const sessionCookie = request.cookies.get('auth_session')?.value;
    if (sessionCookie) {
      try {
        // Look up session in Firestore
        const db = getFirestore();
        const sessionDoc = await db.collection('auth_sessions').doc(sessionCookie).get();
        if (sessionDoc.exists) {
          const session = sessionDoc.data() as { userId: string; token: string };
          userId = session.userId;
          // Get user email from Firestore
          const userDoc = await db.collection('users').doc(userId).get();
          if (userDoc.exists) {
            const userData = userDoc.data() as { email?: string };
            userEmail = userData.email;
          }
        }
      } catch (err) {
        console.error('Checkout API: Error authenticating with session cookie:', err);
      }
    }
    // If session cookie failed, try Authorization header
    if (!userId) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const idToken = authHeader.split(' ')[1];
        try {
          const decoded = await firebaseAdmin.auth.verifyIdToken(idToken);
          userId = decoded.uid;
          userEmail = decoded.email;
        } catch (err) {
          console.error('Checkout API: Error verifying ID token from Authorization header:', err);
        }
      }
    }
    if (!userId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.log('Checkout API: Authentication successful', { userId, userEmail: userEmail || 'no email' });

    // Create a checkout session
    try {
      console.log('Checkout API: Creating session with price:', MONTHLY_SUBSCRIPTION_PRICE_ID);
      
      // Make sure to use a clean string without quotes
      const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://become.emotionally-empowered.com').replace(/['"]/g, '');
      console.log('Using base URL for Stripe redirect:', baseUrl);
      
      const checkoutSession = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price: MONTHLY_SUBSCRIPTION_PRICE_ID,
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: baseUrl + '/subscription/success?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: baseUrl + '/subscription/cancel',
        customer_email: userEmail as string,
        client_reference_id: userId,
        allow_promotion_codes: true,
        metadata: {
          userId: userId,
        },
      });
      
      console.log('Checkout API: Session created successfully');
      return NextResponse.json({ url: checkoutSession.url });
    } catch (stripeError) {
      console.error('Checkout API: Stripe error:', stripeError);
      throw stripeError;
    }
  } catch (error) {
    console.error('Error creating checkout session:', error);
    
    let errorMessage = 'Failed to create checkout session';
    
    // Authentication errors
    if (error instanceof Error) {
      if (error.message.includes('Firebase') || error.message.includes('auth')) {
        errorMessage = 'Authentication error: Please try logging out and back in';
      } else if (error.message.includes('Stripe')) {
        errorMessage = 'Payment processing error: Please try again later';
      }
      
      console.error('Detailed error:', {
        message: error.message,
        stack: error.stack
      });
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
} 