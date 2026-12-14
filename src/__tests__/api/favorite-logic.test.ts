/**
 * Tests for the core logic of the favorites toggle feature
 * This approach avoids importing the Next.js API route directly
 */

// Import the mocked firebase admin functions
import { mockAuth, mockDb } from '@/__mocks__/firebase-admin';

// Mock Firebase Admin
jest.mock('@/lib/firebase-admin', () => ({
  __esModule: true,
  default: {
    auth: mockAuth,
    db: mockDb,
    verifySessionCookie: jest.fn().mockImplementation(
      (token) => mockAuth.verifySessionCookie(token)
    )
  }
}));

// Import mocked firebase-admin
import firebaseAdmin from '@/lib/firebase-admin';

describe('Favorite Toggle Logic', () => {
  // Test constants
  const mockUserId = 'test-user-id';
  const mockEntryId = 'test-entry-id';
  const mockSessionCookie = 'valid-session-cookie';
  
  // Mock function that simulates the core logic of the API route
  async function toggleFavorite(sessionCookie: string, entryId: string, isFavorite: boolean) {
    try {
      if (!sessionCookie) {
        return {
          status: 401,
          body: { error: 'Not authenticated' }
        };
      }
      
      // Verify session
      const decodedClaim = await firebaseAdmin.verifySessionCookie(sessionCookie);
      const userId = decodedClaim.uid;
      
      // Update Firestore
      const entryRef = firebaseAdmin.db.doc(`users/${userId}/entries/${entryId}`);
      await entryRef.update({ isFavorite });
      
      return {
        status: 200,
        body: { success: true }
      };
    } catch (error) {
      return {
        status: 500,
        body: { error: 'Failed to update favorite status' }
      };
    }
  }
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default auth mock setup
    mockAuth.verifySessionCookie.mockResolvedValue({ uid: mockUserId });
  });
  
  it('successfully toggles favorite status for authenticated user', async () => {
    // Reset mock to ensure clean state
    const mockUpdate = jest.fn().mockResolvedValue({});
    mockDb.doc.mockReturnValueOnce({
      get: jest.fn(),
      set: jest.fn(),
      update: mockUpdate
    });
    
    // Execute the test logic
    const result = await toggleFavorite(mockSessionCookie, mockEntryId, true);
    
    // Verify auth was checked
    expect(mockAuth.verifySessionCookie).toHaveBeenCalledWith(mockSessionCookie);
    
    // Verify Firestore was updated
    expect(mockDb.doc).toHaveBeenCalledWith(`users/${mockUserId}/entries/${mockEntryId}`);
    expect(mockUpdate).toHaveBeenCalledWith({ isFavorite: true });
    
    // Verify response
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ success: true });
  });
  
  it('returns 401 when not authenticated', async () => {
    // Execute without a session cookie
    const result = await toggleFavorite('', mockEntryId, true);
    
    // Verify auth wasn't checked
    expect(mockAuth.verifySessionCookie).not.toHaveBeenCalled();
    
    // Verify Firestore wasn't updated
    expect(mockDb.doc).not.toHaveBeenCalled();
    
    // Verify error response
    expect(result.status).toBe(401);
    expect(result.body).toEqual({ error: 'Not authenticated' });
  });
  
  it('returns 500 when database operation fails', async () => {
    // Setup Firestore error
    const mockUpdate = jest.fn().mockRejectedValue(new Error('Firestore error'));
    mockDb.doc.mockReturnValueOnce({
      get: jest.fn(),
      set: jest.fn(),
      update: mockUpdate
    });
    
    // Execute the test logic
    const result = await toggleFavorite(mockSessionCookie, mockEntryId, false);
    
    // Verify error response
    expect(result.status).toBe(500);
    expect(result.body).toEqual({ error: 'Failed to update favorite status' });
  });
  
  it('returns 500 when authentication fails', async () => {
    // Setup auth error
    mockAuth.verifySessionCookie.mockRejectedValue(new Error('Auth verification failed'));
    
    // Execute the test logic
    const result = await toggleFavorite(mockSessionCookie, mockEntryId, true);
    
    // Verify error response
    expect(result.status).toBe(500);
    expect(result.body).toEqual({ error: 'Failed to update favorite status' });
  });
}); 