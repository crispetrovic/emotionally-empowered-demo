// @ts-nocheck
require('dotenv').config({ path: '.env.local' });
const admin = require('firebase-admin');
const { Timestamp } = require('firebase-admin/firestore');
const { db } = require('../lib/firebase-admin');

type FirestoreTimestamp = ReturnType<typeof Timestamp.now>;

interface UserChallenge {
  userId: string;
  completions: Array<{
    lessonId: string;
    completedAt: FirestoreTimestamp;
    completionType: 'legacy_user' | 'legacy_settings' | 'challenge';
  }>;
  latestCompletions: {
    [lessonId: string]: {
      completedAt: FirestoreTimestamp;
      completionType: 'legacy_user' | 'legacy_settings' | 'challenge';
    };
  };
  updatedAt: FirestoreTimestamp;
  createdAt: FirestoreTimestamp;
}

async function migrateUserCompletions() {
  console.log('Starting lesson completion migration...');

  // Fetch all documents from relevant collections
  const usersSnapshot = await db.collection('users').get();
  const userSettingsSnapshot = await db.collection('userSettings').get();
  const userChallengesSnapshot = await db.collection('userChallenges').get();

  // Create a map of existing user challenges
  const existingChallenges = new Map<string, UserChallenge>();
  userChallengesSnapshot.forEach((doc: any) => {
    existingChallenges.set(doc.id, doc.data() as UserChallenge);
  });

  // Process each user
  for (const userDoc of usersSnapshot.docs) {
    const userId = userDoc.id;
    console.log(`Processing user ${userId}...`);

    const userData = userDoc.data();
    const userSettingsDoc = userSettingsSnapshot.docs.find((doc: any) => doc.id === userId);
    const userSettingsData = userSettingsDoc?.data();

    // Initialize or get existing challenge document
    let userChallenge: UserChallenge = existingChallenges.get(userId) || {
      userId,
      completions: [],
      latestCompletions: {},
      updatedAt: Timestamp.now(),
      createdAt: Timestamp.now()
    };

    // Process legacy user data
    for (let i = 1; i <= 5; i++) {
      const completedKey = `lesson${i}Completed`;
      const dateKey = `lesson${i}CompletedAt`;
      
      if (userData[completedKey]) {
        const completedAt = userData[dateKey] instanceof Timestamp 
          ? userData[dateKey] 
          : Timestamp.fromDate(new Date(userData[dateKey] || Date.now()));

        const completion = {
          lessonId: `lesson${i}`,
          completedAt,
          completionType: 'legacy_user' as const
        };

        userChallenge.completions.push(completion);
        userChallenge.latestCompletions[`lesson${i}`] = {
          completedAt: completion.completedAt,
          completionType: completion.completionType
        };
      }
    }

    // Process user settings data
    if (userSettingsData) {
      for (let i = 1; i <= 5; i++) {
        const completedKey = `lesson${i}Completed`;
        const dateKey = `lesson${i}CompletedAt`;
        
        if (userSettingsData[completedKey]) {
          const completedAt = userSettingsData[dateKey] instanceof Timestamp 
            ? userSettingsData[dateKey] 
            : Timestamp.fromDate(new Date(userSettingsData[dateKey] || Date.now()));

          const completion = {
            lessonId: `lesson${i}`,
            completedAt,
            completionType: 'legacy_settings' as const
          };

          userChallenge.completions.push(completion);
          userChallenge.latestCompletions[`lesson${i}`] = {
            completedAt: completion.completedAt,
            completionType: completion.completionType
          };
        }
      }
    }

    // Sort completions by date
    userChallenge.completions.sort((a, b) => 
      a.completedAt.seconds - b.completedAt.seconds
    );

    // Save the updated challenge document
    await db.collection('userChallenges').doc(userId).set(userChallenge);
    console.log(`Completed migration for user ${userId}`);
  }

  console.log('Migration completed successfully!');
}

// Run the migration if this is the main module
if (require.main === module) {
  migrateUserCompletions()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
} 