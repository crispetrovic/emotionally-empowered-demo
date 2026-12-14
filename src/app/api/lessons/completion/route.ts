export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { Timestamp, DocumentData, QueryDocumentSnapshot } from 'firebase-admin/firestore';

interface CompletionRecord {
  lessonId: string | number;
  completedAt: any; // Can be Timestamp, string, or number
  userId?: string;
}

interface ProcessedCompletion {
  lessonId: string;
  completedAt: string | null;
}

// [2024-05-02] Updated interface to match unified lesson completion plan in LESSONPLAN.md
interface UnifiedUserChallenge {
  userId: string;
  completions: Array<{
    lessonId: string;
    completedAt: string;
    completionType: 'standard' | 'entry_based';
    entryDates?: string[];
  }>;
  lessonStates: {
    [lessonId: string]: {
      isCompleted: boolean;
      completedAt: string | null;
      completionType: 'standard' | 'entry_based';
      requiredDays: number;
      currentProgress: {
        uniqueDays: number;
        entryDates?: string[];
      };
      unlocksNextLesson?: boolean;
    };
  };
  updatedAt: string;
  createdAt: string;
}

function processCompletionRecord(record: CompletionRecord): ProcessedCompletion {
  const lessonId = String(record.lessonId);
  let completedAt: string | null = null;

  if (record.completedAt) {
    try {
      if (record.completedAt instanceof Timestamp) {
        completedAt = record.completedAt.toDate().toISOString();
      } else if (typeof record.completedAt === 'string') {
        // Ensure we have a valid date string
        const date = new Date(record.completedAt);
        if (!isNaN(date.getTime())) {
          completedAt = date.toISOString();
        }
      } else if (typeof record.completedAt === 'number') {
        const date = new Date(record.completedAt);
        if (!isNaN(date.getTime())) {
          completedAt = date.toISOString();
        }
      }
    } catch (error) {
      console.error('Error processing completion date:', error);
      completedAt = null;
    }
  }

  return { lessonId, completedAt };
}

export const GET = async (request: NextRequest) => {
  try {
    console.log('📥 [api/lessons/completion] GET request received', { 
      url: request.url,
      method: request.method
    });
    // Get and verify the authorization token
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('🚫 [api/lessons/completion] No authorization token provided');
      return NextResponse.json(
        { error: 'No authorization token provided' },
        { status: 401 }
      );
    }
    const token = authHeader.split(' ')[1];
    let userId;
    try {
      const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
      userId = decodedToken.uid;
      console.log('👤 [api/lessons/completion] User authenticated for GET request:', userId);

      try {
        // [2024-05-02] First, check if the user has a unified challenges document
        // This implements the structure from LESSONPLAN.md
        console.log('🔍 [api/lessons/completion] Checking for unified userChallenges document');
        const unifiedDocRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
        const unifiedDocSnapshot = await unifiedDocRef.get();
        
        let completions: ProcessedCompletion[] = [];
        
        if (unifiedDocSnapshot.exists) {
          // Process data from the unified document format
          console.log('✅ [api/lessons/completion] Found unified userChallenges document');
          const unifiedData = unifiedDocSnapshot.data() as UnifiedUserChallenge;
          
          if (unifiedData.completions && Array.isArray(unifiedData.completions)) {
            completions = unifiedData.completions.map(completion => ({
              lessonId: String(completion.lessonId),
              completedAt: completion.completedAt
            }));
            console.log(`📊 [api/lessons/completion] Found ${completions.length} completions in unified format`);
          }
        } else {
          // Fall back to the legacy format (multiple documents)
          console.log('⚠️ [api/lessons/completion] No unified document found, falling back to legacy format');
          
          // Get user's lesson completions from the old format
          const completionsSnapshot = await firebaseAdmin.db
            .collection('userChallenges')
            .where('userId', '==', userId)
            .where('type', '==', 'lesson')
            .get();

          console.log('📊 [api/lessons/completion] Found legacy completions:', completionsSnapshot.size);
          
          completions = completionsSnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => {
            const data = doc.data();
            return {
              lessonId: String(data.lessonId),
              completedAt: data.completedAt
            };
          });
        }

        // [2024-05-02] Return in a format that maintains backward compatibility
        // Both the completions (for new code) and completedLessons (for backward compatibility)
        console.log('📤 [api/lessons/completion] Returning completions data:', { 
          count: completions.length 
        });
        
        return NextResponse.json({
          completions,
          completedLessons: completions // For backward compatibility
        });
      } catch (dbError: any) {
        console.error('❌ [api/lessons/completion] Database error:', dbError);
        return NextResponse.json(
          { error: 'Failed to fetch lesson completions', details: dbError.message },
          { status: 500 }
        );
      }
    } catch (authError: any) {
      console.error('❌ [api/lessons/completion] Auth error:', authError);
      return NextResponse.json(
        { error: authError.message },
        { status: 401 }
      );
    }
  } catch (error: any) {
    console.error('❌ [api/lessons/completion] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

export const POST = async (request: NextRequest) => {
  try {
    if (process.env.NODE_ENV !== 'production') {
      console.log('📥 [api/lessons/completion] POST request received', { 
        url: request.url,
        method: request.method
      });
    }
    // Require Firebase ID token in Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authentication token provided' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    let userId;
    try {
      const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
      userId = decodedToken.uid;
      if (process.env.NODE_ENV !== 'production') {
        console.log('[api/lessons/completion] Authenticated userId:', userId);
      }
    } catch (authError) {
      if (process.env.NODE_ENV !== 'production') {
        console.error('[api/lessons/completion] Auth error:', authError);
      }
      return NextResponse.json({ error: 'Invalid authentication token' }, { status: 401 });
    }
    
    // Get the lesson completion data from the request body
    const body = await request.json();
    if (process.env.NODE_ENV !== 'production') {
      console.log('[api/lessons/completion] Request body:', body);
    }
    const { lessonId, completionType = 'standard', entryDate } = body;
    
    // Validate lessonId
    if (!lessonId) {
      return NextResponse.json({ error: 'Lesson ID is required' }, { status: 400 });
    }
    
    // Format lessonId as a string
    const lessonIdStr = String(lessonId);
    
    // Get the current timestamp
    const now = new Date().toISOString();
    
    // First check if there's a unified document for this user
    const userChallengesRef = firebaseAdmin.db.collection('userChallenges').doc(userId);
    const docSnap = await userChallengesRef.get();
    
    if (process.env.NODE_ENV !== 'production') {
      console.log('[api/lessons/completion] userChallenges doc exists:', docSnap.exists);
    }
    // Check if the unified document exists, else create one
    if (docSnap.exists) {
      // Get current completions
      const userData = docSnap.data() || {};
      const completions = userData.completions || [];
      if (process.env.NODE_ENV !== 'production') {
        console.log('[api/lessons/completion] Existing completions BEFORE:', JSON.stringify(completions));
      }
      // Check if this lesson is already completed
      const existingCompletion = completions.find((completion: any) => String(completion.lessonId) === lessonIdStr);
      
      if (existingCompletion) {
        // For lessons 4 and 5, we need to track unique entry dates
        if ((lessonIdStr === '4' || lessonIdStr === '5') && entryDate) {
          if (!existingCompletion.entryDates) {
            existingCompletion.entryDates = [];
          }
          // Only add the entry date if it's not already present
          if (!existingCompletion.entryDates.includes(entryDate)) {
            existingCompletion.entryDates.push(entryDate);
            // If we've reached 7 unique dates, update the completion timestamp
            if (existingCompletion.entryDates.length >= 7) {
              existingCompletion.completedAt = now;
            }
          }
        } else {
          // For other lessons, just update the completion timestamp
          existingCompletion.completedAt = now;
        }
      } else {
        // Create a new completion record
        const newCompletion: any = {
          lessonId: lessonIdStr,
          completedAt: now,
          completionType
        };
        // For lessons 4 and 5, initialize entry dates array
        if ((lessonIdStr === '4' || lessonIdStr === '5') && entryDate) {
          newCompletion.entryDates = [entryDate];
          // Only set completedAt if we already have 7 entries
          if (newCompletion.entryDates.length < 7) {
            newCompletion.completedAt = null;
          }
        }
        completions.push(newCompletion);
      }
      if (process.env.NODE_ENV !== 'production') {
        console.log('[api/lessons/completion] Existing completions AFTER:', JSON.stringify(completions));
      }
      // Update the document with new completions
      await userChallengesRef.update({
        completions,
        updatedAt: now
      });
    } else {
      // Create a new document with initial completion
      const initialCompletion: any = {
        lessonId: lessonIdStr,
        completedAt: now,
        completionType
      };
      // For lessons 4 and 5, initialize entry dates array
      if ((lessonIdStr === '4' || lessonIdStr === '5') && entryDate) {
        initialCompletion.entryDates = [entryDate];
        // Only set completedAt if we already have 7 entries
        if (initialCompletion.entryDates.length < 7) {
          initialCompletion.completedAt = null;
        }
      }
      if (process.env.NODE_ENV !== 'production') {
        console.log('[api/lessons/completion] Creating new userChallenges doc with:', JSON.stringify(initialCompletion));
      }
      await userChallengesRef.set({
        completions: [initialCompletion],
        createdAt: now,
        updatedAt: now
      });
    }
    // Get all completions for the user to return as response
    let completions = [];
    // Get from the unified document first
    const updatedDocSnap = await userChallengesRef.get();
    if (updatedDocSnap.exists) {
      const data = updatedDocSnap.data();
      if (data && Array.isArray(data.completions)) {
        completions = data.completions;
      }
    } else {
      // Fall back to fetching from legacy format
      try {
        // This is for backward compatibility with legacy data structure
        const completionsSnapshot = await firebaseAdmin.db
          .collection('userChallenges')
          .where('userId', '==', userId)
          .where('type', '==', 'lesson')
          .get();
        if (!completionsSnapshot.empty) {
          if (process.env.NODE_ENV !== 'production') {
            console.log('📊 [api/lessons/completion] Found legacy completions:', completionsSnapshot.size);
          }
          completions = completionsSnapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => {
            const data = doc.data();
            return {
              lessonId: String(data.lessonId),
              completedAt: data.completedAt || now,
              completionType: 'standard'
            };
          });
        }
      } catch (error) {
        if (process.env.NODE_ENV !== 'production') {
          console.error('Error fetching legacy completions:', error);
        }
      }
    }
    // Return the updated completions
    return NextResponse.json({
      success: true,
      completions
    });
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('Error in lesson completion:', error);
    }
    return NextResponse.json({ error: 'Failed to process lesson completion' }, { status: 500 });
  }
}; 