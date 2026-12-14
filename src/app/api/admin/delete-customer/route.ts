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
    // Get the authorization token from the request header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify the token and get the user
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    
    // Check if the user is an admin using custom claims
    if (decodedToken.isAdmin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    // Get the request body
    const body = await request.json();
    const { customerEmail } = body;
    
    if (!customerEmail) {
      return NextResponse.json({ error: 'Customer email is required' }, { status: 400 });
    }
    
    console.log(`Admin ${decodedToken.email} deleting customer: ${customerEmail}`);
    
    // Get user by email
    const userRecord = await firebaseAdmin.auth.getUserByEmail(customerEmail);
    
    // Get customer from Stripe
    const stripeCustomers = await stripe.customers.list({
      email: customerEmail,
      limit: 1
    });
    
    const stripeCustomer = stripeCustomers.data[0];
    
    // Results
    const results = {
      authDeleted: false,
      stripeDeleted: false,
      subscriptionsDeleted: false,
      firestoreEntriesDeleted: false
    };
    
    // Delete Stripe customer (and all subscriptions)
    if (stripeCustomer) {
      console.log(`Deleting Stripe customer ${stripeCustomer.id}`);
      
      // Get all subscriptions for this customer
      const subscriptions = await stripe.subscriptions.list({
        customer: stripeCustomer.id,
        status: 'all'
      });
      
      // Cancel all subscriptions for this customer
      for (const subscription of subscriptions.data) {
        await stripe.subscriptions.cancel(subscription.id);
      }
      results.subscriptionsDeleted = true;
      
      // Delete the Stripe customer
      await stripe.customers.del(stripeCustomer.id);
      results.stripeDeleted = true;
    } else {
      console.log('No Stripe customer found');
    }
    
    // Delete the user's entries in Firestore
    try {
      // Get all entries for this user
      const entriesSnapshot = await firebaseAdmin.db
        .collection('entries')
        .where('userId', '==', userRecord.uid)
        .get();
      
      // Delete each entry
      const deletePromises = entriesSnapshot.docs.map((doc: any) => doc.ref.delete());
      await Promise.all(deletePromises);
      
      // Delete the user's data in the users collection
      await firebaseAdmin.db.collection('users').doc(userRecord.uid).delete();
      
      results.firestoreEntriesDeleted = true;
    } catch (error) {
      console.error('Error deleting Firestore entries:', error);
    }
    
    // Delete the Firebase Auth user
    await firebaseAdmin.auth.deleteUser(userRecord.uid);
    results.authDeleted = true;
    
    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error('Error deleting customer:', error);
    return NextResponse.json(
      { error: 'Failed to delete customer' },
      { status: 500 }
    );
  }
} 