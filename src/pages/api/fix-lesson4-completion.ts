import type { NextApiRequest, NextApiResponse } from 'next';
import firebaseAdmin from '@/lib/firebase-admin';
import logger from '@/utils/logger';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Get auth token from request
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
    const userId = decodedToken.uid;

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

    // Check if the user has enough entries for lesson 4 completion
    if (uniqueDates.size < 7) {
      return res.status(200).json({
        success: false,
        message: 'Not enough unique entry dates for lesson 4 completion',
        uniqueEntryDatesCount: uniqueDates.size,
        required: 7
      });
    }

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

    // Create the lesson 4 completion record
    const lesson4Completion = {
      lessonId: '4',
      completedAt: latestDate,
      userId: userId
    };

    // Check if there's already a lesson 4 completion
    let existingCompletions = [];
    let hasLesson4Completion = false;
    
    if (docSnap.exists) {
      const userData = docSnap.data();
      existingCompletions = userData?.completions || [];
      hasLesson4Completion = existingCompletions.some(
        (c: any) => c.lessonId === '4' || c.lessonId === 4
      );
    }

    // If there's no lesson 4 completion already, add it
    if (!hasLesson4Completion) {
      // Add the new completion
      const updatedCompletions = [...existingCompletions, lesson4Completion];
      
      await userChallengesRef.set({
        completions: updatedCompletions,
        latestCompletions: {
          ...docSnap.exists ? (docSnap.data()?.latestCompletions || {}) : {},
          '4': lesson4Completion
        },
        updatedAt: new Date().toISOString()
      }, { merge: true });

      return res.status(200).json({
        success: true,
        message: 'Lesson 4 completion added',
        completion: lesson4Completion
      });
    } else {
      return res.status(200).json({
        success: false,
        message: 'Lesson 4 completion already exists',
        existingCompletions: existingCompletions.filter((c: any) => c.lessonId === '4' || c.lessonId === 4)
      });
    }
  } catch (error: any) {
    logger.error('Fix lesson 4 API error', error, undefined, userId, '/pages/api/fix-lesson4-completion.ts');
    return res.status(500).json({ error: error.message });
  }
} 