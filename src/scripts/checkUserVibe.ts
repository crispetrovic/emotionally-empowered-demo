const admin = require('firebase-admin');
import type { App } from 'firebase-admin/app';
import type { DocumentData } from 'firebase-admin/firestore';

// Initialize Firebase Admin if it hasn't been initialized
let app: App;
try {
  app = admin.app();
} catch {
  const serviceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  };

  app = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

async function checkUserVibe() {
  try {
    const db = admin.firestore(app);
    const usersSnapshot = await db.collection('users').get();
    
    console.log('All users in database:');
    usersSnapshot.forEach((doc: DocumentData) => {
      console.log('User document:', {
        id: doc.id,
        data: doc.data()
      });
    });
  } catch (error) {
    console.error('Error checking user vibe:', error);
  }
}

// Run the check
checkUserVibe(); 