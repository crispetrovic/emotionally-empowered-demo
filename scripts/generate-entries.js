const admin = require('firebase-admin');

const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
};

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

// Get user ID from command line argument
const userId = process.argv[2];
if (!userId) {
  console.error('Please provide a user ID as a command line argument');
  process.exit(1);
}

const emotions = ['GRATEFUL', 'HAPPY', 'CALM', 'ANXIOUS', 'SAD', 'ANGRY', 'EXCITED', 'PROUD'];
const locations = ['Home', 'Work', 'Park', 'Gym', 'Coffee Shop'];
const actions = ['log', 'empowerment', 'affirmation', 'root-cause'];

// Function to generate random entries
async function generateEntries() {
  const now = new Date();
  const entries = [];

  for (let i = 0; i < 10; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - Math.floor(Math.random() * 7)); // Random date within last week
    
    const entry = {
      emotion: emotions[Math.floor(Math.random() * emotions.length)],
      location: locations[Math.floor(Math.random() * locations.length)],
      action: actions[Math.floor(Math.random() * actions.length)],
      summary: `Test entry ${i + 1}`,
      description: `This is a test entry number ${i + 1}`,
      timestamp: date.toISOString(),
      userId,
      isFavorite: Math.random() > 0.8 // 20% chance of being favorite
    };
    
    entries.push(entry);
  }

  // Sort entries by timestamp
  entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Add entries to Firestore
  for (const entry of entries) {
    await db.collection(`users/${userId}/entries`).add(entry);
    console.log('Added entry:', entry);
  }
}

generateEntries().then(() => process.exit(0)).catch(error => {
  console.error('Error:', error);
  process.exit(1);
}); 