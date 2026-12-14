import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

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

const vibes = [
  "You can do it!",
  "Believe in yourself",
  "You are capable",
  "Stay positive",
  "Stay strong",
  "You've got this",
  "Keep going",
  "You are amazing",
  "You are worthy",
  "You are valuable",
  "You are enough",
  "You are important",
  "You are unique",
  "You are special",
  "You are talented",
  "You are intelligent",
  "You are creative",
  "You are powerful",
  "You are resourceful",
  "You are resilient",
  "You are loved",
  "You are appreciated",
  "You are important",
  "You are valuable",
  "You are worthy",
  "You are enough",
  "You are capable",
  "You are strong",
  "You are powerful",
  "You are resilient",
  "You are determined",
  "You are motivated",
  "You are courageous",
  "You are inspiring",
  "You are a force to be reckoned with",
  "You are amazing",
  "You are unique",
  "You are special",
  "You are one of a kind",
  "You are a valuable person",
  "You are an asset",
  "You are a treasure",
  "You are a blessing",
  "You are a gift to the world",
  "You are a valuable member of society",
  "You have a purpose",
  "You have a destiny",
  "You have a mission",
  "You have a calling",
  "You have a role to play",
  "You have a contribution to make",
  "You have a voice",
  "You have a vision",
  "You have a dream",
  "You have a goal",
  "You have a passion",
  "You have a fire in your heart",
  "You have a spark in your soul",
  "You have a light in your eyes",
  "You have a smile that lights up the room",
  "You have a laugh that warms the heart",
  "You have a kindness that touches the soul",
  "You have a generosity that changes lives",
  "You have a wisdom that guides others",
  "You have a strength that carries others",
  "You have a love that transforms the world",
  "You have a heart of gold",
  "You have a soul of fire",
  "You have a spirit of adventure",
  "You have a mind of brilliance",
  "You have a will of steel",
  "You have a determination that knows no bounds",
  "You have a perseverance that never gives up",
  "You have a courage that never falters",
  "You have a hope that never dies",
  "You have a faith that never wavers",
  "You have a trust that never falters",
  "You have a confidence that never falters",
  "You have a joy that never fades",
  "You have a peace that never ends",
  "You have a patience that never runs out",
  "You have a kindness that never wears thin",
  "You have a love that never fails",
  "You have a life that is worth living",
  "You have a future that is worth fighting for",
  "You have a past that has made you who you are",
  "You have the present, which is a gift",
  "You have today, which is a new opportunity",
  "You have tomorrow, which is a new promise",
  "You have yesterday, which has made you stronger",
  "You have today, which is a new beginning",
  "You have tomorrow, which is a new hope",
  "You have a past that has taught you valuable lessons",
  "You have the present, which is a precious moment",
  "You have a future that is full of potential",
  "You have today, and it is full of possibilities",
  "Today is a new day",
  "Everything will be okay",
  "You are loved",
  "You are appreciated",
  "You are important",
  "You are valuable",
  "You are worthy",
  "You are enough",
  "You are strong",
  "You are amazing",
  "You are unique",
  "You are special",
  "You are talented",
  "You are intelligent",
  "You are creative",
  "You are resourceful",
  "You are resilient",
  "You are beautiful",
  "You are worthy of happiness",
  "You are worthy of love",
  "You are worthy of success",
  "You are worthy of kindness",
  "You are worthy of respect",
  "You are worthy of forgiveness",
  "You are worthy of gratitude",
  "You are worthy of compassion",
  "You are worthy of joy",
  "You are worthy of peace",
  "You are worthy of prosperity",
  "You are worthy of abundance",
  "You are worthy of freedom",
  "You are worthy of trust",
  "You are worthy of comfort",
  "You are worthy of healing",
  "You are worthy of growth",
  "You are worthy of change",
  "You are worthy of hope",
  "You are worthy of a brighter future",
  "You deserve to be happy",
  "You deserve to be loved",
  "You deserve to be successful",
  "You deserve to be respected",
  "You deserve to be forgiven",
  "You deserve to be grateful",
  "You deserve to be compassionate",
  "You deserve to be joyful",
  "You deserve to be peaceful",
  "You deserve to be prosperous",
  "You are doing fantastic"
];

async function initVibes() {
  try {
    console.log('Starting vibes initialization...');
    
    // Add each vibe to the collection
    for (const message of vibes) {
      await db.collection('vibes').add({
        message,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      console.log(`Added vibe: ${message}`);
    }
    
    console.log('Vibes initialization complete!');
  } catch (error) {
    console.error('Error initializing vibes:', error);
  }
}

initVibes(); 