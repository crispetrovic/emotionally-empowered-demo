const admin = require('firebase-admin');
const Stripe = require('stripe');

// Initialize Firebase Admin with service account
const serviceAccount = require('../service-account.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// The email of the user to reset subscription
const userEmail = process.argv[2] || process.env.USER_EMAIL;

if (!userEmail) {
  console.error('Please provide a user email as an argument or USER_EMAIL environment variable');
  console.error('Usage: node reset-subscription.js <email>');
  process.exit(1);
}

async function resetSubscription() {
  try {
    console.log(`Resetting subscription for user: ${userEmail}`);
    
    // 1. Get the user from Firebase Auth
    const userRecord = await admin.auth().getUserByEmail(userEmail);
    const userId = userRecord.uid;
    console.log(`Found user with ID: ${userId}`);
    
    // 2. Get the user's document from Firestore
    const db = admin.firestore();
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      console.log(`No Firestore document found for user ${userId}, creating one`);
      // Create empty user document if doesn't exist
      await db.collection('users').doc(userId).set({
        email: userEmail,
        subscriptionStatus: 'free'
      });
    } else {
      console.log('Found user document in Firestore');
      
      // 3. Get the subscription and customer IDs
      const userData = userDoc.data();
      const subscriptionId = userData.subscriptionId;
      const customerId = userData.customerId;
      
      // 4. Cancel the subscription in Stripe if it exists
      if (subscriptionId) {
        try {
          console.log(`Cancelling subscription in Stripe: ${subscriptionId}`);
          await stripe.subscriptions.cancel(subscriptionId);
          console.log('Subscription cancelled successfully');
        } catch (error) {
          console.log('Error cancelling subscription (might not exist):', error.message);
        }
      }
      
      // 5. Delete the customer in Stripe if it exists
      if (customerId) {
        try {
          console.log(`Deleting customer in Stripe: ${customerId}`);
          // First check for and cancel any active subscriptions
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
        } catch (error) {
          console.log('Error deleting customer (might not exist):', error.message);
        }
      }
      
      // 6. Reset the user's subscription data in Firestore
      console.log(`Resetting subscription data in Firestore for ${userId}`);
      await db.collection('users').doc(userId).update({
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
    }
    
    console.log('Successfully reset subscription data');
    process.exit(0);
  } catch (error) {
    console.error('Error resetting subscription:', error);
    process.exit(1);
  }
}

resetSubscription(); 