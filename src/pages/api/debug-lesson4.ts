import type { NextApiRequest, NextApiResponse } from 'next';
import firebaseAdmin from '@/lib/firebase-admin';
import logger from '@/utils/logger';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  let userId: string | undefined = undefined;
  try {
    // Get auth token from request
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    userId = decodedToken.uid;

    // Get entries for lesson 4 tracking
    const entriesRef = firebaseAdmin.db.collection('entries').where('userId', '==', userId);
    const entriesSnapshot = await entriesRef.get();

    // Process entries to get unique dates
    const uniqueDates = new Set();
    entriesSnapshot.forEach((doc) => {
      const entry = doc.data();
      if (entry.date || entry.timestamp) {
        // Use either date or timestamp, preferring date if available
        const dateStr = entry.date ? entry.date.split('T')[0] : new Date(entry.timestamp).toISOString().split('T')[0];
        uniqueDates.add(dateStr);
      }
    });

    // Get latest entry date
    let latestDate = '';
    entriesSnapshot.forEach((doc) => {
      const entry = doc.data();
      const entryDate = entry.date || (entry.timestamp ? new Date(entry.timestamp).toISOString() : '');
      if (entryDate && (!latestDate || entryDate > latestDate)) {
        latestDate = entryDate;
      }
    });

    // Get user's challenge completions
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const docSnap = await userChallengesRef.get();

    const completions = docSnap.exists ? docSnap.data()?.completions || [] : [];

    return res.status(200).json({
      debug: true,
      uniqueEntryDatesCount: uniqueDates.size,
      uniqueDates: Array.from(uniqueDates),
      latestEntryDate: latestDate,
      wouldCreateLesson4Completion: uniqueDates.size >= 7,
      completions: completions,
      userChallengesExists: docSnap.exists,
      lesson4Completion: {
        lessonId: '4',
        completedAt: latestDate
      }
    });
  } catch (error: any) {
    logger.error('Debug API error', error, undefined, userId, '/pages/api/debug-lesson4.ts');
    return res.status(500).json({ error: error.message });
  }
} 