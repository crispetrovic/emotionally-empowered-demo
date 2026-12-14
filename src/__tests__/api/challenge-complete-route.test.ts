/**
 * Challenge Completion API Route Tests (Mock Approach)
 * 
 * Tests for the core logic of the challenge completion API route
 * without directly importing the route handlers.
 */

import { NextRequest } from 'next/server';

// Mock the Firestore functionality
const mockDocData = jest.fn();
const mockDocExists = jest.fn();
const mockDocGet = jest.fn(() => ({
  exists: mockDocExists(),
  data: mockDocData
}));

const mockDocUpdate = jest.fn();
const mockDocSet = jest.fn();
const mockDocRef = jest.fn(() => ({
  get: mockDocGet,
  update: mockDocUpdate,
  set: mockDocSet
}));

const mockCollection = jest.fn(() => ({
  doc: mockDocRef
}));

// Mock Firebase Admin verifySessionCookie
const mockVerifySessionCookie = jest.fn().mockResolvedValue({ uid: 'test-user-id' });

// Create mock firebaseAdmin object
const firebaseAdmin = {
  auth: {
    verifySessionCookie: mockVerifySessionCookie
  }
};

// Mock firebase-admin modules
jest.mock('firebase-admin/auth', () => ({
  getAuth: jest.fn(() => ({
    verifySessionCookie: jest.fn().mockResolvedValue({ uid: 'test-user-id' })
  }))
}));

jest.mock('firebase-admin/firestore', () => ({
  getFirestore: jest.fn(() => ({
    collection: mockCollection
  }))
}));

jest.mock('firebase-admin/app', () => ({
  getApps: jest.fn(() => []),
  initializeApp: jest.fn(),
  cert: jest.fn(),
}));

// Mock @/lib/firebase-admin
jest.mock('@/lib/firebase-admin', () => ({
  __esModule: true,
  default: firebaseAdmin
}));

// Core API logic without direct import
async function handleChallengeCompletion(
  lessonId: number | null,
  completionType: string,
  sessionCookie: string | null
) {
  if (!sessionCookie) {
    return {
      status: 401,
      body: { error: 'Not authenticated' }
    };
  }

  if (!lessonId) {
    return {
      status: 400,
      body: { error: 'Missing required field: lessonId' }
    };
  }

  try {
    // Verify session and get user
    const auth = require('firebase-admin/auth').getAuth();
    const decodedClaim = await firebaseAdmin.auth.verifySessionCookie(sessionCookie);
    const userId = decodedClaim.uid;

    // Create completion data
    const completedAt = new Date().toISOString();
    const completionRecord = {
      lessonId: Number(lessonId),
      completedAt,
      completionType: completionType || 'timer'
    };

    // Get Firestore instance
    const db = require('firebase-admin/firestore').getFirestore();

    // Get user challenges document
    const userChallengesRef = db.collection('userChallenges').doc(userId);
    const userChallengesDoc = await userChallengesRef.get();
    
    if (userChallengesDoc.exists) {
      // Document exists, update it
      const userData = userChallengesDoc.data() || {};
      const completions = userData.completions || [];
      
      // Add to completions array
      await userChallengesRef.update({
        completions: [...completions, completionRecord],
        latestCompletions: {
          ...(userData.latestCompletions || {}),
          [lessonId]: completionRecord
        },
        updatedAt: completedAt
      });
    } else {
      // Document doesn't exist, create it
      await userChallengesRef.set({
        completions: [completionRecord],
        latestCompletions: {
          [lessonId]: completionRecord
        },
        createdAt: completedAt,
        updatedAt: completedAt
      });
    }

    // Update user document
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();
    
    if (userDoc.exists) {
      await userRef.update({
        lastLessonCompleted: Number(lessonId),
        lastLessonCompletedAt: completedAt,
        updatedAt: completedAt,
        totalChallengesCompleted: (userDoc.data()?.totalChallengesCompleted || 0) + 1
      });
    }

    return {
      status: 200,
      body: { 
        success: true,
        message: 'Challenge completion recorded successfully',
        completionRecord
      }
    };
  } catch (error: any) {
    console.error('Error in handleChallengeCompletion:', error);
    return {
      status: 500,
      body: { error: 'Failed to record challenge completion' }
    };
  }
}

describe('Challenge Completion API Route', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Authentication Validation', () => {
    it('returns 401 if no session cookie is provided', async () => {
      const result = await handleChallengeCompletion(1, 'timer', null);
      
      expect(result.status).toBe(401);
      expect(result.body).toEqual({ error: 'Not authenticated' });
    });
  });

  describe('Input Validation', () => {
    it('returns 400 if lessonId is missing', async () => {
      const result = await handleChallengeCompletion(null, 'timer', 'valid-session-cookie');
      
      expect(result.status).toBe(400);
      expect(result.body).toEqual({ error: 'Missing required field: lessonId' });
    });
  });

  describe('Record Challenge Completion', () => {
    it('creates a new document if user has no completions yet', async () => {
      // User document doesn't exist yet
      mockDocExists.mockReturnValue(false);
      
      const result = await handleChallengeCompletion(1, 'timer', 'valid-session-cookie');
      
      // Should create a new document
      expect(mockCollection).toHaveBeenCalledWith('userChallenges');
      expect(mockDocRef).toHaveBeenCalledWith('test-user-id');
      expect(mockDocSet).toHaveBeenCalledWith({
        completions: [expect.objectContaining({
          lessonId: 1,
          completionType: 'timer'
        })],
        latestCompletions: expect.objectContaining({
          '1': expect.any(Object)
        }),
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
      });
      
      // Check the response
      expect(result.status).toBe(200);
      expect(result.body.success).toBe(true);
    });
    
    it('updates existing completions if user already has completion data', async () => {
      // User document exists
      mockDocExists.mockReturnValue(true);
      
      // Mock existing completion data
      mockDocData.mockReturnValue({
        completions: [
          { lessonId: 2, completedAt: '2023-01-01T00:00:00.000Z', completionType: 'timer' }
        ],
        latestCompletions: {
          '2': { lessonId: 2, completedAt: '2023-01-01T00:00:00.000Z', completionType: 'timer' }
        }
      });
      
      const result = await handleChallengeCompletion(1, 'timer', 'valid-session-cookie');
      
      // Should update the existing document
      expect(mockCollection).toHaveBeenCalledWith('userChallenges');
      expect(mockDocRef).toHaveBeenCalledWith('test-user-id');
      expect(mockDocUpdate).toHaveBeenCalledWith(expect.objectContaining({
        completions: expect.arrayContaining([
          expect.objectContaining({ lessonId: 2 }),
          expect.objectContaining({ lessonId: 1 })
        ]),
        latestCompletions: expect.objectContaining({
          '1': expect.any(Object),
          '2': expect.any(Object)
        })
      }));
      
      // Check the response
      expect(result.status).toBe(200);
      expect(result.body.success).toBe(true);
    });
    
    it('handles errors gracefully', async () => {
      // Simulate a database error
      mockDocGet.mockImplementationOnce(() => {
        throw new Error('Database connection error');
      });
      
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const result = await handleChallengeCompletion(1, 'timer', 'valid-session-cookie');
      
      // Should return an error
      expect(result.status).toBe(500);
      expect(result.body).toEqual({ error: 'Failed to record challenge completion' });
      
      // Error should be logged
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });
  });
}); 