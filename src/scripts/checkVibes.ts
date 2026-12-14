import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
require('dotenv').config({ path: '.env.local' });

// Initialize Firebase Admin with service account
const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
};

const app = initializeApp({
  credential: cert(serviceAccount as any)
});

const db = getFirestore(app);

async function checkVibes() {
  try {
    const vibesSnapshot = await db.collection('vibes').get();
    
    console.log('All vibes in database:');
    vibesSnapshot.forEach((doc) => {
      console.log('Vibe document:', {
        id: doc.id,
        data: doc.data()
      });
    });
  } catch (error) {
    console.error('Error checking vibes:', error);
  }
}

checkVibes(); 