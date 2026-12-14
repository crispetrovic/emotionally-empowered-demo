const admin = require('firebase-admin');

// Initialize Firebase Admin with service account
const serviceAccount = require('../service-account.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// The email of the user to make admin
const userEmail = process.env.USER_EMAIL;

async function setUserAsAdmin() {
  try {
    // Get the user by email
    const user = await admin.auth().getUserByEmail(userEmail);
    
    // Set custom claims
    await admin.auth().setCustomUserClaims(user.uid, {
      admin: true
    });
    
    console.log(`Successfully set admin privileges for user: ${userEmail}`);
    process.exit(0);
  } catch (error) {
    console.error('Error setting admin privileges:', error);
    process.exit(1);
  }
}

if (!userEmail) {
  console.error('Please provide USER_EMAIL environment variable');
  process.exit(1);
}

setUserAsAdmin(); 