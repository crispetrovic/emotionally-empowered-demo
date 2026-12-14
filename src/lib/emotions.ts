import { collection, getDocs, query, doc, setDoc, getFirestore } from 'firebase/firestore';
import { FirebaseApp } from 'firebase/app';
import { app } from './firebase';
import { prefetchData } from '@/utils/prefetch';
import { User } from 'firebase/auth';
import { apiRequest } from '@/lib/api/apiClient';
import logger from '@/utils/logger';

export interface Emotion {
  id: string;
  name: string;
  displayName?: string;
  color?: string;
  emoji?: string;
  description?: string;
  order?: number;
  valence?: number;
  arousal?: number;
}

const EMOTIONS_COLLECTION = 'emotions';
const getDb = () => getFirestore(app as FirebaseApp);

// Default emotions to use as fallback if API fails
const defaultEmotions: Emotion[] = [
  { id: 'grateful', name: 'Grateful', displayName: 'Grateful', description: 'Feeling thankful', color: '#9d8ec7', order: 1 },
  { id: 'happy', name: 'Happy', displayName: 'Happy', description: 'Feeling joy', color: '#eab308', order: 2 },
  { id: 'sad', name: 'Sad', displayName: 'Sad', description: 'Feeling down', color: '#6B7280', order: 3 },
  { id: 'neutral', name: 'Neutral', displayName: 'Neutral', description: 'Feeling neither positive nor negative', color: '#9CA3AF', order: 4 },
];

export const getEmotions = async (user?: User | null): Promise<Emotion[]> => {
  try {
    if (user) {
      // Try fetching from API first
      try {
        // Use the apiRequest utility with error handling
        const data = await apiRequest<{emotions: Emotion[]}>('/api/emotions', {}, user);
        if (data && data.emotions && Array.isArray(data.emotions)) {
          return data.emotions.map((emotion: any) => ({
            id: emotion.id,
            name: emotion.name,
            displayName: emotion.name,
            emoji: emotion.emoji,
            description: emotion.description,
            // Add fallback color based on valence
            color: emotion.color || (emotion.valence > 0 ? '#4CAF50' : 
                                   emotion.valence < 0 ? '#F44336' : '#9E9E9E'),
            // Add default order if not present
            order: emotion.order || 99
          }));
        }
        
        // Use prefetch as fallback
        logger.debug('API response missing emotions array, trying prefetch');
        const results = await prefetchData(user, ['/api/emotions'], { force: true });
        if (results && results[0]?.data?.emotions) {
          return results[0].data.emotions;
        }
      } catch (err) {
        logger.warn('Error fetching emotions from API, trying Firestore fallback:', err);
        // Fall through to Firestore access
      }
    }

    // Try Firestore access as fallback
    try {
      const emotionsRef = collection(getDb(), EMOTIONS_COLLECTION);
      const querySnapshot = await getDocs(query(emotionsRef));
      
      if (!querySnapshot.empty) {
        return querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as Emotion));
      }
    } catch (fbError) {
      logger.warn('Error getting emotions from Firestore:', fbError);
    }
    
    // Use default emotions as last resort
    logger.debug('Using default emotions as fallback');
    return defaultEmotions;
  } catch (error: any) {
    logger.error('Error getting emotions:', error);
    // Return default emotions instead of throwing to prevent cascading failures
    return defaultEmotions;
  }
};

export const initializeEmotions = async () => {
  try {
    logger.debug('Starting emotions initialization...');
    
    const defaultEmotions: Omit<Emotion, 'id'>[] = [
      {
        name: 'GRATEFUL',
        displayName: 'Grateful',
        color: '#9d8ec7',
        description: 'Feeling thankful and appreciative',
        order: 1
      },
      {
        name: 'HAPPY',
        displayName: 'Happy',
        color: '#eab308',
        description: 'Feeling joyful and content',
        order: 2
      },
      {
        name: 'CALM',
        displayName: 'Calm',
        color: '#2196F3',
        description: 'Feeling peaceful and relaxed',
        order: 3
      },
      {
        name: 'ANXIOUS',
        displayName: 'Anxious',
        color: '#D97706',
        description: 'Feeling worried or uneasy',
        order: 4
      },
      {
        name: 'SAD',
        displayName: 'Sad',
        color: '#6B7280',
        description: 'Feeling down or unhappy',
        order: 5
      },
      {
        name: 'ANGRY',
        displayName: 'Angry',
        color: '#800020',
        description: 'Feeling frustrated or mad',
        order: 6
      },
      {
        name: 'EXCITED',
        displayName: 'Excited',
        color: '#228B22',
        description: 'Feeling enthusiastic and eager',
        order: 7
      },
      {
        name: 'PROUD',
        displayName: 'Proud',
        color: '#6B46C1',
        description: 'Feeling accomplished and satisfied',
        order: 8
      },
      {
        name: 'AFRAID',
        displayName: 'Afraid',
        color: '#1e3a8a',
        description: 'Feeling scared or fearful',
        order: 9
      },
      {
        name: 'EMBARRASSED',
        displayName: 'Embarrassed',
        color: '#CD5C5C',
        description: 'Feeling self-conscious or uncomfortable',
        order: 10
      },
      {
        name: 'LONELY',
        displayName: 'Lonely',
        color: '#5B7EB0',
        description: 'Feeling isolated or alone',
        order: 11
      },
      {
        name: 'NEUTRAL',
        displayName: 'Neutral',
        color: '#9CA3AF',
        description: 'Feeling neither positive nor negative',
        order: 12
      }
    ];

    // Check if collection exists and has documents
    const emotionsRef = collection(getDb(), EMOTIONS_COLLECTION);
    const existingEmotions = await getDocs(query(emotionsRef));
    
    if (!existingEmotions.empty) {
      logger.debug('Emotions collection already exists with data. Skipping initialization.');
      return;
    }

    logger.debug('Adding emotions to Firestore...');
    
    // Add each emotion to Firestore with a custom ID
    for (const emotion of defaultEmotions) {
      logger.debug(`Adding emotion: ${emotion.name}`);
      const docRef = doc(getDb(), EMOTIONS_COLLECTION, emotion.name.toLowerCase());
      await setDoc(docRef, emotion);
    }
    
    logger.debug('Emotions initialization completed successfully');
  } catch (error: any) {
    logger.error('Error in initializeEmotions:', error);
    throw new Error(`Failed to initialize emotions: ${error?.message || 'Unknown error'}`);
  }
}; 