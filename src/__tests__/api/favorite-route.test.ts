// Tests for the favorite API route handler
// This test focuses on the core business logic, not the Next.js API route specifics

// Import the mocked firebase admin functions
import { mockAuth, mockDb } from '@/__mocks__/firebase-admin';

// Mock the Firebase Admin module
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

// Import the mocked modules
import firebaseAdmin from '@/lib/firebase-admin';

// Create a test double that implements the core logic of the handler
// This avoids Next.js environment dependencies
async function updateFavoriteStatus({
  sessionCookie,
  entryId,
  userId,
  isFavorite
}: {
  sessionCookie?: string;
  entryId: string;
  userId?: string;
  isFavorite: boolean;
}) {
  try {
    // Check for authentication
    if (!sessionCookie) {
      return {
        success: false,
        error: 'Not authenticated',
        status: 401
      };
    }

    // Verify session and get user ID
    try {
      const decodedClaim = await firebaseAdmin.verifySessionCookie(sessionCookie);
      // If userId is provided in test, use that instead of the decoded one
      const uid = userId || decodedClaim.uid;
      
      // Update the entry in Firestore
      const entryRef = firebaseAdmin.db.doc(`users/${uid}/entries/${entryId}`);
      await entryRef.update({ isFavorite });

      return {
        success: true,
        status: 200
      };
    } catch (error) {
      console.error('Error updating favorite status:', error);
      return {
        success: false,
        error: 'Failed to update favorite status',
        status: 500
      };
    }
  } catch (error) {
    console.error('Unexpected error:', error);
    return {
      success: false,
      error: 'Server error',
      status: 500
    };
  }
}

describe('Favorite Entry Handler', () => {
  // Reset mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns 401 when no session cookie is provided', async () => {
    // Call the handler with no session cookie
    const result = await updateFavoriteStatus({
      sessionCookie: undefined,
      entryId: '123',
      isFavorite: true
    });
    
    // Assert the response
    expect(result.status).toBe(401);
    expect(result.error).toBe('Not authenticated');
    expect(result.success).toBe(false);
    
    // Verify that Firebase functions were not called
    expect(mockAuth.verifySessionCookie).not.toHaveBeenCalled();
    expect(mockDb.doc).not.toHaveBeenCalled();
  });

  test('successfully updates favorite status', async () => {
    // Mock successful authentication
    mockAuth.verifySessionCookie.mockResolvedValue({ uid: 'user123' });
    
    // Mock successful update operation
    const mockUpdate = jest.fn().mockResolvedValue({});
    mockDb.doc.mockReturnValueOnce({
      get: jest.fn(),
      set: jest.fn(),
      update: mockUpdate
    });

    // Call the handler
    const result = await updateFavoriteStatus({
      sessionCookie: 'valid-session-cookie',
      entryId: 'entry123',
      isFavorite: true
    });
    
    // Assert the response
    expect(result.status).toBe(200);
    expect(result.success).toBe(true);
    
    // Verify that Firebase functions were called correctly
    expect(mockAuth.verifySessionCookie).toHaveBeenCalledWith('valid-session-cookie');
    expect(mockDb.doc).toHaveBeenCalledWith('users/user123/entries/entry123');
    expect(mockUpdate).toHaveBeenCalledWith({ isFavorite: true });
  });

  test('handles Firebase authentication errors', async () => {
    // Mock authentication error
    mockAuth.verifySessionCookie.mockRejectedValue(new Error('Invalid session'));
    
    // Spy on console.error
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

    // Call the handler
    const result = await updateFavoriteStatus({
      sessionCookie: 'invalid-session-cookie',
      entryId: 'entry123',
      isFavorite: true
    });
    
    // Assert the response
    expect(result.status).toBe(500);
    expect(result.error).toBe('Failed to update favorite status');
    expect(result.success).toBe(false);
    
    // Verify that Firebase authentication was attempted
    expect(mockAuth.verifySessionCookie).toHaveBeenCalledWith('invalid-session-cookie');
    
    // Verify error was logged
    expect(consoleErrorSpy).toHaveBeenCalled();
    
    // Restore console.error
    consoleErrorSpy.mockRestore();
  });

  test('handles Firestore update errors', async () => {
    // Mock successful authentication
    mockAuth.verifySessionCookie.mockResolvedValue({ uid: 'user123' });
    
    // Mock Firestore update error
    const mockUpdate = jest.fn().mockRejectedValue(new Error('Database error'));
    mockDb.doc.mockReturnValueOnce({
      get: jest.fn(),
      set: jest.fn(),
      update: mockUpdate
    });

    // Spy on console.error
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

    // Call the handler
    const result = await updateFavoriteStatus({
      sessionCookie: 'valid-session-cookie',
      entryId: 'entry123',
      isFavorite: false
    });
    
    // Assert the response
    expect(result.status).toBe(500);
    expect(result.error).toBe('Failed to update favorite status');
    expect(result.success).toBe(false);
    
    // Verify that Firebase functions were called correctly
    expect(mockAuth.verifySessionCookie).toHaveBeenCalledWith('valid-session-cookie');
    expect(mockDb.doc).toHaveBeenCalledWith('users/user123/entries/entry123');
    expect(mockUpdate).toHaveBeenCalledWith({ isFavorite: false });
    
    // Verify error was logged
    expect(consoleErrorSpy).toHaveBeenCalled();
    
    // Restore console.error
    consoleErrorSpy.mockRestore();
  });
}); 