export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';

// Debug logging for NODE_ENV
console.log('Current NODE_ENV:', process.env.NODE_ENV);

interface LessonData {
  id: string;
  title: string;
  description: string;
  content: string;
  challenge: string;
  showChallengeTimer: boolean;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

const INITIAL_LESSONS = [
  {
    id: 1,
    title: "Practice Presence in the Moment",
    description: "Learn techniques to stay present and mindful in your daily life.",
    content: `Being present means fully engaging with your current experience without distraction. Mindfulness practices help you develop this skill, allowing you to experience life more fully and reduce stress.

The constant pull of technology, worries about the future, and rumination about the past can prevent us from experiencing the richness of our present moments. When we practice presence, we develop the ability to engage wholly with whatever we're doing.

#### How to Practice Presence

Start with simple breathing exercises, focusing your attention on each breath. Notice the sensation of air entering your nostrils, filling your lungs, and then leaving your body. When your mind wanders (and it will), gently bring your attention back to your breath without judgment.

Try to practice this for 5-10 minutes daily to strengthen your ability to stay present. Over time, you can extend this mindful awareness to everyday activities like eating, walking, or listening to others.`,
    challenge: `Today's Challenge: Set aside 5 minutes to practice mindful breathing. Find a quiet space, sit comfortably, and focus on your breath. Feel the sensation of air moving in and out of your body.

When your mind wanders, gently bring your attention back to your breath without judgment. Notice how this brief practice affects your state of mind.

Try to apply this same quality of attention to one routine activity today, such as washing dishes or brushing your teeth. Be fully present with the sensations, sounds, and movements involved.`,
    showChallengeTimer: true
  },
  {
    id: 2,
    title: "Practice Self-Awareness",
    description: "Develop a deeper understanding of your emotions, thoughts, and behaviors.",
    content: `Self-awareness is the foundation of emotional intelligence. It involves recognizing your emotions as they arise and understanding your typical reactions.

#### Why Self-Awareness Matters
When we understand our own emotional patterns, we can make more conscious choices about how we respond to situations instead of reacting automatically. Self-awareness gives us the power to change unhelpful behaviors and cultivate more beneficial ones.

#### How to Develop Self-Awareness
Keep a journal to track emotional patterns. Take a few minutes each day to reflect on your experiences. Ask yourself:
- What triggered this feeling?
- How did I respond?
- What underlying beliefs might be influencing my reaction?

Regular reflection builds self-awareness over time, creating a stronger foundation for emotional growth.`,
    challenge: `Your challenge is to implement a self-awareness practice everyday for 20 minutes for the next 7 days.

Schedule these 20 minute slots for the next week, right now - starting with today. These are non-negotiable. These 20 minutes are essentially 'self-care time'. You're working on caring for yourself, and improving your ability to be more self-aware.

During each session:
1. Find a quiet space where you won't be interrupted
2. Set a timer for 20 minutes
3. Use this time to observe your thoughts, emotions, and physical sensations
4. Write down what you notice without judgment
5. Look for patterns in your emotional responses

Remember: This is not about changing anything - it's about developing awareness of what is already there.`,
    showChallengeTimer: true
  },
  {
    id: 3,
    title: "Practice Self-Acceptance",
    description: "Embrace all aspects of yourself with compassion and understanding.",
    content: "Self-acceptance means acknowledging your strengths and weaknesses without harsh judgment. Practice speaking to yourself with the same kindness you'd offer a good friend. Replace self-criticism with self-compassion. Remember that imperfection is part of being human, and your worth isn't determined by your achievements or mistakes.",
    challenge: "Today's Challenge: Write a compassionate letter to yourself as if you were writing to a dear friend who has the same struggles or insecurities that you do. What words of kindness and understanding would you offer? Read this letter to yourself when you need a reminder to practice self-acceptance.",
    showChallengeTimer: false
  },
  {
    id: 4,
    title: "Objectively Observe Your Experiences",
    description: "Learn to observe your experiences without judgment or attachment.",
    content: "Objective observation involves stepping back from your experiences and viewing them with curiosity rather than judgment. Practice labeling your thoughts and feelings without attaching stories to them: 'I notice anxiety arising' instead of 'I'm anxious because everything's going wrong.' This creates space between you and your experiences.",
    challenge: "Today's Challenge: Choose a routine activity (like washing dishes or walking) and practice being a neutral observer. Notice the physical sensations, sounds, and thoughts that arise without labeling them as good or bad. Simply observe with curiosity and openness.",
    showChallengeTimer: false
  },
  {
    id: 5,
    title: "Subjectively Process Your Experiences",
    description: "Develop healthy ways to process and integrate your emotional experiences.",
    content: "After observing your experiences objectively, it's important to process them in a healthy way. This might involve journaling, talking with a trusted person, creative expression, or quiet reflection. Ask yourself what your emotions are telling you and what needs they might be highlighting. Look for patterns and consider how your experiences shape your understanding of yourself and the world.",
    challenge: "Today's Challenge: Choose a recent emotional experience and explore it through a creative medium—writing, drawing, movement, or any form of expression that appeals to you. Focus on expressing the emotion itself rather than the story around it. How does this type of processing differ from your usual approach?",
    showChallengeTimer: false
  }
];

/**
 * Admin endpoint to initialize lessons collection if it doesn't exist
 * This should be used only for development purposes or initial setup
 */
export async function POST(request: NextRequest) {
  try {
    // Get and verify the authorization token
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    
    try {
      // Verify admin status
      const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
      console.log('Admin initiating lessons for user:', decodedToken.uid);
      
      // Check if user is an admin using the isAdmin claim
      if (decodedToken.isAdmin !== true) {
        return NextResponse.json(
          { error: 'Unauthorized: Admin access required' },
          { status: 403 }
        );
      }
      
      // Verify this is allowed in the current environment
      if (process.env.NODE_ENV !== 'development' && process.env.NODE_ENV !== 'test') {
        return NextResponse.json(
          { error: 'This endpoint is disabled in production' },
          { status: 403 }
        );
      }

      try {
        // Check if lessons collection exists and has documents
        const lessonsSnapshot = await firebaseAdmin.db.collection('lessons').get();
        
        if (!lessonsSnapshot.empty) {
          return NextResponse.json({
            status: 'skipped',
            message: 'Lessons collection already contains data',
            count: lessonsSnapshot.size
          });
        }
        
        // Initialize the lessons collection with data that matches the actual schema
        const results = [];
        for (const lesson of INITIAL_LESSONS) {
          // Use the numeric id as the document ID to match existing structure
          const docRef = await firebaseAdmin.db.collection('lessons').doc(String(lesson.id)).set({
            ...lesson,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            createdBy: decodedToken.email || decodedToken.uid,
            updatedBy: decodedToken.email || decodedToken.uid
          });
          
          results.push({
            id: lesson.id,
            title: lesson.title,
            description: lesson.description,
            content: lesson.content,
            challenge: lesson.challenge,
            showChallengeTimer: lesson.showChallengeTimer,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        }
        
        return NextResponse.json({
          status: 'success',
          message: 'Lessons collection initialized successfully',
          count: results.length,
          lessons: results
        });
      } catch (dbError: any) {
        console.error('Database error:', dbError);
        return NextResponse.json(
          { error: 'Failed to initialize lessons', details: dbError.message },
          { status: 500 }
        );
      }
    } catch (authError: any) {
      console.error('Auth error:', authError);
      return NextResponse.json(
        { error: authError.message },
        { status: 401 }
      );
    }
  } catch (error: any) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 