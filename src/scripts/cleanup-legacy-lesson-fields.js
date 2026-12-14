require('dotenv').config({ path: '.env.local' });
const admin = require('firebase-admin');
const { FieldValue } = require('firebase-admin/firestore');

// Initialize Firebase Admin if not already initialized
try {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      // The private key comes as a string with "\n" characters
      // We need to replace them with actual newlines
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    })
  });
} catch (error) {
  if (!/already exists/i.test(error.message)) {
    console.error('Firebase Admin initialization error:', error);
    throw error;
  }
  // App already initialized
}

const db = admin.firestore();

async function cleanupLegacyLessonFields() {
  console.log('Starting cleanup of legacy lesson completion fields...');

  try {
    // Get all users
    const usersSnapshot = await db.collection('users').get();
    console.log(`Found ${usersSnapshot.size} users to process`);

    // Get all userSettings
    const userSettingsSnapshot = await db.collection('userSettings').get();
    console.log(`Found ${userSettingsSnapshot.size} userSettings to process`);

    // Fields to remove from users collection (lessons 1-5)
    const userFieldsToRemove = [
      'lesson1Completed', 'lesson1CompletedAt',
      'lesson2Completed', 'lesson2CompletedAt',
      'lesson3Completed', 'lesson3CompletedAt',
      'lesson4Completed', 'lesson4CompletedAt',
      'lesson5Completed', 'lesson5CompletedAt'
    ];

    // Fields to remove from userSettings collection (only lessons 1-3)
    const settingsFieldsToRemove = [
      'lesson1Completed', 'lesson1CompletedAt',
      'lesson2Completed', 'lesson2CompletedAt',
      'lesson3Completed', 'lesson3CompletedAt'
    ];

    // Process users collection
    console.log('\nProcessing users collection...');
    for (const userDoc of usersSnapshot.docs) {
      const userId = userDoc.id;
      console.log(`\nProcessing user ${userId}...`);
      
      // Create update object
      const updateObj = {};
      userFieldsToRemove.forEach(field => {
        updateObj[field] = FieldValue.delete();
      });

      // Log fields that will be removed
      const userData = userDoc.data();
      const fieldsToBeRemoved = userFieldsToRemove.filter(field => field in userData);
      if (fieldsToBeRemoved.length > 0) {
        console.log('Fields to be removed:', fieldsToBeRemoved);
        await db.collection('users').doc(userId).update(updateObj);
        console.log('Fields removed successfully');
      } else {
        console.log('No legacy fields found');
      }
    }

    // Process userSettings collection
    console.log('\nProcessing userSettings collection...');
    for (const settingsDoc of userSettingsSnapshot.docs) {
      const userId = settingsDoc.id;
      console.log(`\nProcessing userSettings for ${userId}...`);
      
      // Create update object
      const updateObj = {};
      settingsFieldsToRemove.forEach(field => {
        updateObj[field] = FieldValue.delete();
      });

      // Log fields that will be removed
      const settingsData = settingsDoc.data();
      const fieldsToBeRemoved = settingsFieldsToRemove.filter(field => field in settingsData);
      if (fieldsToBeRemoved.length > 0) {
        console.log('Fields to be removed:', fieldsToBeRemoved);
        await db.collection('userSettings').doc(userId).update(updateObj);
        console.log('Fields removed successfully');
      } else {
        console.log('No legacy fields found');
      }
    }

    console.log('\nCleanup completed successfully!');
  } catch (error) {
    console.error('Error during cleanup:', error);
    throw error;
  }
}

// Run the cleanup
cleanupLegacyLessonFields()
  .then(() => {
    console.log('Script completed successfully');
    process.exit(0);
  })
  .catch(error => {
    console.error('Script failed:', error);
    process.exit(1);
  }); 