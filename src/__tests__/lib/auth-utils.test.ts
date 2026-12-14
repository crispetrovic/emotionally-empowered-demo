// Mock Firebase and window before importing
jest.mock('@/lib/firebase', () => {
  const mockAuth = {
    currentUser: null
  };
  
  return {
    auth: mockAuth
  };
});

// Mock the Firebase auth object directly
const mockAuth = jest.requireMock('@/lib/firebase').auth;

// Mock fetch globally
global.fetch = jest.fn();

// Mock window.location
const mockLocation = {
  href: '',
  search: ''
};

Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true
});

// Mock provider instance
const mockProviderInstance = {
  setCustomParameters: jest.fn()
};

// Import after mocks are set up
import { 
  signInWithGoogle, 
  signOutUser, 
  isAuthenticated, 
  createSessionCookie, 
  destroySession, 
  redirectAfterAuth 
} from '@/lib/auth-utils';
import { auth } from '@/lib/firebase';
import { GoogleAuthProvider, signInWithRedirect, signOut } from 'firebase/auth';

// Mock Firebase auth functions
jest.mock('firebase/auth', () => ({
  GoogleAuthProvider: jest.fn().mockImplementation(() => mockProviderInstance),
  signInWithRedirect: jest.fn(),
  signOut: jest.fn()
}));

// [2024-06-09] Updated error logging assertions to mock logger utility instead of console.error due to logger refactor.
jest.mock('@/utils/logger', () => ({
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
}));
import logger from '@/utils/logger';

describe('Auth Utility Functions', () => {
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Reset window.location
    mockLocation.href = '';
    mockLocation.search = '';
    
    // Reset fetch mock
    (global.fetch as jest.Mock).mockReset();
  });

  describe('signInWithGoogle', () => {
    it('throws error about disabled client-side flow', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      // The function should throw a specific error about disabled client-side flow
      await expect(signInWithGoogle()).rejects.toThrow(
        '[CRITICAL ERROR] The client-side Google sign-in flow has been disabled'
      );

      consoleSpy.mockRestore();
    });

    it('directs users to use AuthContext implementation', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      // The function should mention the AuthContext implementation
      await expect(signInWithGoogle()).rejects.toThrow(
        'You MUST use signInWithGoogle from AuthContext instead'
      );

      consoleSpy.mockRestore();
    });
  });
  
  describe('signOutUser', () => {
    test('calls signOut with auth', async () => {
      // Mock the signOut to resolve
      (signOut as jest.Mock).mockResolvedValue(undefined);
      
      await signOutUser();
      
      // Verify signOut was called with auth
      expect(signOut).toHaveBeenCalledWith(auth);
    });
    
    test('throws error when signOut fails', async () => {
      // Mock the signOut to throw an error
      const mockError = new Error('Sign out failed');
      (signOut as jest.Mock).mockRejectedValue(mockError);
      
      // Verify the function throws
      await expect(signOutUser()).rejects.toThrow('Sign out failed');
      
      // Verify error was logged
      expect(logger.error).toHaveBeenCalledWith(
        'Error signing out:', 
        expect.any(Error)
      );
    });
  });
  
  describe('isAuthenticated', () => {
    test('returns false when currentUser is null', () => {
      // Make sure currentUser is null
      mockAuth.currentUser = null;
      
      const result = isAuthenticated();
      
      expect(result).toBe(false);
    });
    
    test('returns true when currentUser is not null', () => {
      // Set currentUser to a mock user
      mockAuth.currentUser = { uid: 'test-uid' } as unknown;
      
      const result = isAuthenticated();
      
      expect(result).toBe(true);
      
      // Reset currentUser
      mockAuth.currentUser = null;
    });
  });
  
  describe('createSessionCookie', () => {
    test('sends POST request to session API with ID token', async () => {
      // Mock fetch to return success
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({ success: true })
      });
      
      const result = await createSessionCookie('mock-id-token');
      
      // Verify fetch was called with correct params
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/auth/session',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ idToken: 'mock-id-token' }),
        }
      );
      
      // Verify result is correct
      expect(result).toEqual({ success: true });
    });
    
    test('throws error when fetch fails', async () => {
      // Mock fetch to return error
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false
      });
      // Verify the function throws
      await expect(createSessionCookie('mock-id-token')).rejects.toThrow('Failed to create session');
      // Verify error was logged
      expect(logger.error).toHaveBeenCalled();
    });
  });
  
  describe('destroySession', () => {
    test('sends DELETE request to session API', async () => {
      // Mock fetch to return success
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({ success: true })
      });
      
      const result = await destroySession();
      
      // Verify fetch was called with correct params
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/auth/session',
        {
          method: 'DELETE',
        }
      );
      
      // Verify result is correct
      expect(result).toEqual({ success: true });
    });
    
    test('throws error when fetch fails', async () => {
      // Mock fetch to return error
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false
      });
      // Verify the function throws
      await expect(destroySession()).rejects.toThrow('Failed to destroy session');
      // Verify error was logged
      expect(logger.error).toHaveBeenCalled();
    });
  });
  
  describe('redirectAfterAuth', () => {
    test('redirects to default URL when no redirect parameter', () => {
      mockLocation.search = '';
      
      redirectAfterAuth();
      
      expect(mockLocation.href).toBe('/home');
    });
    
    test('redirects to custom URL when provided', () => {
      mockLocation.search = '';
      
      redirectAfterAuth('/dashboard');
      
      expect(mockLocation.href).toBe('/dashboard');
    });
    
    test('redirects to URL from redirect parameter when available', () => {
      mockLocation.search = '?redirect=/profile';
      
      redirectAfterAuth();
      
      expect(mockLocation.href).toBe('/profile');
    });
    
    test('prioritizes redirect parameter over custom URL', () => {
      mockLocation.search = '?redirect=/settings';
      
      redirectAfterAuth('/dashboard');
      
      expect(mockLocation.href).toBe('/settings');
    });
  });
}); 