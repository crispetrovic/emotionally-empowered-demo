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

export async function POST(request: NextRequest) {
  try {
    // Get the session cookie
    const sessionCookie = request.cookies.get('__session')?.value;
    const token = request.headers.get('authorization')?.split('Bearer ')[1];
    
    if (!sessionCookie && !token) {
      console.error('Customer Portal: No authentication credentials provided');
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    let userId;
    let userEmail;
    let userData: Record<string, any>;
    
    try {
      // Try to authenticate with session cookie first or fall back to token
      if (sessionCookie) {
        console.log('Customer Portal: Authenticating with session cookie');
        const decodedClaim = await firebaseAdmin.auth.verifySessionCookie(sessionCookie);
        userId = decodedClaim.uid;
        userEmail = decodedClaim.email;
      } else if (token) {
        console.log('Customer Portal: Authenticating with token');
        const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
        userId = decodedToken.uid;
        userEmail = decodedToken.email;
      }
      
      if (!userId) {
        throw new Error('Authentication failed - no user ID');
      }
      
      console.log("Customer Portal: Found user ID:", userId, "Email:", userEmail);
      
      // Get the user document from Firestore
      const userDoc = await firebaseAdmin.db.collection('users').doc(userId).get();
      
      if (!userDoc.exists) {
        console.error('Customer Portal: User document not found in database');
        throw new Error('User not found in database');
      }
      
      userData = userDoc.data() || {};
      console.log("Customer Portal: User data retrieved:", {
        hasCustomerId: !!userData?.customerId,
        hasSubscriptionId: !!userData?.subscriptionId,
        subscriptionStatus: userData?.subscriptionStatus
      });
    } catch (error) {
      console.error('Customer Portal: Authentication or database error:', error);
      // Extract customerId from cookie as fallback mechanism
      const customerIdCookie = request.cookies.get('stripeCustomerId')?.value;
      
      if (customerIdCookie) {
        console.log("Customer Portal: Using customer ID from cookie as fallback:", customerIdCookie);
        userData = { customerId: customerIdCookie };
      } else {
        return NextResponse.json({ error: 'Failed to authenticate user' }, { status: 401 });
      }
    }

    // Check if user has a customerId in Stripe
    if (!(userData as Record<string, any>)?.customerId) {
      console.log("Customer Portal: No customer ID found for user, checking Stripe by email");
      
      if (!userEmail) {
        console.error("Customer Portal: No email available to search for customer");
        return NextResponse.json({ error: 'No Stripe customer found and no email to search with' }, { status: 400 });
      }
      
      try {
        // Try to find an existing customer by email
        const customers = await stripe.customers.list({
          email: userEmail || '',
          limit: 1
        });
        
        if (customers.data.length > 0) {
          // Found an existing customer with this email
          const customerId = customers.data[0].id;
          console.log(`Customer Portal: Found existing Stripe customer by email: ${customerId}`);
          
          // Update the user's record with the found customerId
          await firebaseAdmin.db.collection('users').doc(userId || '').update({
            customerId: customerId
          });
          
          userData = { ...userData, customerId };
        } else {
          // No customer found, create a new one
          console.log("Customer Portal: Creating new Stripe customer");
          const newCustomer = await stripe.customers.create({
            email: userEmail || '',
            metadata: {
              userId: userId || ''
            }
          });
          
          // Update the user's record with the new customerId
          await firebaseAdmin.db.collection('users').doc(userId || '').update({
            customerId: newCustomer.id
          });
          
          console.log(`Customer Portal: Created new Stripe customer: ${newCustomer.id}`);
          userData = { ...userData, customerId: newCustomer.id };
        }
      } catch (stripeError) {
        console.error('Customer Portal: Error searching or creating Stripe customer:', stripeError);
        return NextResponse.json({ 
          error: 'Failed to find or create Stripe customer',
          details: stripeError instanceof Error ? stripeError.message : 'Unknown error'
        }, { status: 500 });
      }
    }

    console.log("Customer Portal: Creating portal session for customer:", userData.customerId);
    
    // Create the portal session with just the customer ID and return URL
    try {
      // Make sure to use a clean string without quotes
      const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://become.emotionally-empowered.com').replace(/['"]/g, '');
      // Add timestamp to prevent caching issues
      const timestamp = Date.now();
      // Construct the return URL with the fromStripePortal parameter
      const returnUrl = `${baseUrl}/settings?fromStripePortal=true&ts=${timestamp}`;
      console.log("Customer Portal: Return URL:", returnUrl);
      
      const session = await stripe.billingPortal.sessions.create({
        customer: (userData as Record<string, any>).customerId,
        return_url: returnUrl,
      });
      
      console.log("Customer Portal: Session created successfully, URL:", session.url.substring(0, 60) + '...');
      
      // Set customer ID in cookie for potential fallback authentication
      const response = NextResponse.json({ url: session.url });
      response.cookies.set('stripeCustomerId', userData.customerId, { 
        httpOnly: true, 
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 7, // 1 week
        path: '/' 
      });
      
      return response;
    } catch (stripeError: any) {
      console.error('Customer Portal: Stripe API error:', stripeError);
      console.error('Customer Portal: Error details:', stripeError.message);
      
      // Return a more specific error message from Stripe if available
      return NextResponse.json({ 
        error: 'Failed to create portal session',
        details: stripeError.message || 'Unknown Stripe error'
      }, { status: 500 });
    }
  } catch (error: any) {
    console.error('Customer Portal: Unexpected error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error.message || 'Unknown error'
    }, { status: 500 });
  }
} 