export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import firebaseAdmin from '@/lib/firebase-admin';
import { v4 as uuidv4 } from 'uuid';
import { addCorsHeaders } from '@/app/api/cors';

interface Emotion {
  id: string;
  name: string;
  emoji: string;
  description: string;
  valence: number;  // Positive (1) to negative (-1)
  arousal: number;  // High (1) to low (-1)
}

export async function GET(request: NextRequest) {
  const requestId = uuidv4().slice(0, 8);
  console.log(`[${requestId}] Emotions API request received`);

  // Check if this is part of the authentication flow
  const isAuthFlow = request.headers.get('x-auth-flow') === 'true';
  if (isAuthFlow) {
    console.log(`[${requestId}] Request identified as part of authentication flow`);
  }

  const authHeader = request.headers.get('authorization');
  
  // For debugging and tracking - try to verify the token if provided
  // but don't require authentication for this endpoint
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    
    if (token && firebaseAdmin?.auth) {
      try {
        const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
        console.log(`[${requestId}] Token verified successfully for user: ${decodedToken.uid}`);
      } catch (error: any) {
        // Just log the error, don't fail the request
        console.warn(`[${requestId}] Token verification failed (non-critical):`, {
          message: error.message,
          code: error.code,
        });
      }
    }
  }

  // Standard emotion set based on the circumplex model of affect
  const emotions: Emotion[] = [
    // High arousal, positive valence
    { id: 'excited', name: 'Excited', emoji: '🤩', description: 'Full of energy and enthusiasm', valence: 0.8, arousal: 0.8 },
    { id: 'joyful', name: 'Joyful', emoji: '😄', description: 'Feeling great happiness and delight', valence: 0.9, arousal: 0.6 },
    { id: 'proud', name: 'Proud', emoji: '😊', description: 'Feeling satisfaction from achievements', valence: 0.7, arousal: 0.5 },
    { id: 'inspired', name: 'Inspired', emoji: '✨', description: 'Mentally stimulated to do something', valence: 0.8, arousal: 0.7 },
    
    // Low arousal, positive valence
    { id: 'content', name: 'Content', emoji: '😌', description: 'In a state of peaceful satisfaction', valence: 0.6, arousal: -0.2 },
    { id: 'calm', name: 'Calm', emoji: '😌', description: 'Free from agitation or strong emotion', valence: 0.5, arousal: -0.5 },
    { id: 'relaxed', name: 'Relaxed', emoji: '😎', description: 'Free from tension and anxiety', valence: 0.6, arousal: -0.6 },
    { id: 'grateful', name: 'Grateful', emoji: '🙏', description: 'Feeling thankful for something', valence: 0.7, arousal: -0.1 },
    
    // Neutral valence
    { id: 'curious', name: 'Curious', emoji: '🤔', description: 'Eager to learn or know something', valence: 0.3, arousal: 0.3 },
    { id: 'surprised', name: 'Surprised', emoji: '😲', description: 'Feeling astonishment from something unexpected', valence: 0.0, arousal: 0.7 },
    { id: 'nostalgic', name: 'Nostalgic', emoji: '🕰️', description: 'Experiencing a sentimental longing for the past', valence: 0.1, arousal: -0.2 },
    { id: 'bored', name: 'Bored', emoji: '😒', description: 'Feeling weary due to lack of interest', valence: -0.3, arousal: -0.4 },
    
    // Low arousal, negative valence
    { id: 'sad', name: 'Sad', emoji: '😢', description: 'Feeling or showing sorrow', valence: -0.7, arousal: -0.3 },
    { id: 'disappointed', name: 'Disappointed', emoji: '😞', description: 'Sad because something was not as good as expected', valence: -0.6, arousal: -0.2 },
    { id: 'lonely', name: 'Lonely', emoji: '😔', description: 'Sad because one has no friends or company', valence: -0.7, arousal: -0.4 },
    { id: 'tired', name: 'Tired', emoji: '😴', description: 'In need of sleep or rest', valence: -0.4, arousal: -0.8 },
    
    // High arousal, negative valence
    { id: 'angry', name: 'Angry', emoji: '😠', description: 'Feeling or showing strong annoyance or displeasure', valence: -0.8, arousal: 0.8 },
    { id: 'anxious', name: 'Anxious', emoji: '😰', description: 'Experiencing worry, unease, or nervousness', valence: -0.6, arousal: 0.7 },
    { id: 'frustrated', name: 'Frustrated', emoji: '😤', description: 'Feeling or expressing distress and annoyance', valence: -0.7, arousal: 0.5 },
    { id: 'stressed', name: 'Stressed', emoji: '😩', description: 'Experiencing mental or emotional strain or tension', valence: -0.7, arousal: 0.6 }
  ];

  // Return the emotions with CORS headers for cross-origin requests
  const response = NextResponse.json({ emotions });
  return addCorsHeaders(request, response);
} 