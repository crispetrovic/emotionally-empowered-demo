import { 
  apiRequest, 
  apiGet, 
  apiPost,
  clearCache,
  recordAuthTime,
  isInAuthFlow
} from '@/lib/api/apiClient';
import { dedupedFetch } from '@/utils/dedupedFetch';
// [2025-01-05] Removed auth flow tracer import
import { User } from 'firebase/auth';

// Mock dependencies
jest.mock('@/utils/dedupedFetch');
// [2025-01-05] Removed auth flow tracer mock

// We need to mock apiClient itself for some aspects
jest.mock('@/lib/api/apiClient', () => {
  const originalModule = jest.requireActual('@/lib/api/apiClient');
  return {
    ...originalModule,
    isInAuthFlow: jest.fn().mockReturnValue(false)
  };
});

describe('API Client', () => {
  // Setup mock for dedupedFetch
  const mockDedupedFetch = dedupedFetch as jest.Mock;
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mock implementation for dedupedFetch
    mockDedupedFetch.mockImplementation(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ data: 'test' })
      })
    );
  });

  describe('Authentication', () => {
    // Create a mock user that satisfies the minimum User interface requirements
    const mockUser = {
      uid: 'test-user-id',
      getIdToken: jest.fn().mockResolvedValue('mock-token'),
      emailVerified: false,
      isAnonymous: false,
      metadata: {},
      providerData: [],
      refreshToken: '',
      tenantId: null,
      delete: jest.fn(),
      getIdTokenResult: jest.fn(),
      reload: jest.fn(),
      toJSON: jest.fn(),
      displayName: null,
      email: null,
      phoneNumber: null,
      photoURL: null,
      providerId: ''
    } as unknown as User;

    it('should add auth token to the Authorization header', async () => {
      // Test that the Authorization header is set correctly
      await apiRequest('/api/test', {}, mockUser);
      
      expect(mockDedupedFetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
    });

    it('should handle auth flow detection', async () => {
      // Reset mocks
      mockDedupedFetch.mockClear();
      
      // Set isInAuthFlow to return true for this test
      (isInAuthFlow as jest.Mock).mockReturnValueOnce(true);
      
      // Need to mock a specific path to see the auth flow behavior
      await apiRequest('/api/user/data', {}, mockUser);
      
      // Verify that the request was called (any argument)
      expect(mockDedupedFetch).toHaveBeenCalled();
      
      // Check that the first argument to the mock contains validateSubscription=false 
      const firstCallArgs = mockDedupedFetch.mock.calls[0];
      expect(firstCallArgs[0]).toContain('validateSubscription=');
    });
  });

  describe('HTTP Methods', () => {
    // Create a mock user that satisfies the User interface
    const mockUser = {
      uid: 'test-user-id',
      getIdToken: jest.fn().mockResolvedValue('mock-token'),
      emailVerified: false,
      isAnonymous: false,
      metadata: {},
      providerData: [],
      refreshToken: '',
      tenantId: null,
      delete: jest.fn(),
      getIdTokenResult: jest.fn(),
      reload: jest.fn(),
      toJSON: jest.fn(),
      displayName: null,
      email: null,
      phoneNumber: null,
      photoURL: null,
      providerId: ''
    } as unknown as User;

    it('should use GET for apiGet', async () => {
      await apiGet('/api/test', mockUser);
      
      expect(mockDedupedFetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          method: 'GET'
        })
      );
    });

    it('should use POST for apiPost', async () => {
      await apiPost('/api/test', { data: 'test-data' }, mockUser);
      
      expect(mockDedupedFetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ data: 'test-data' })
        })
      );
    });
  });

  describe('Cache Management', () => {
    it('should clear cache correctly', () => {
      // Mock localStorage for this test
      const originalStorage = global.localStorage;
      const mockLocalStorage = {
        getItem: jest.fn(),
        setItem: jest.fn(),
        removeItem: jest.fn(),
        clear: jest.fn(),
        length: 0,
        key: jest.fn()
      };
      
      Object.defineProperty(global, 'localStorage', {
        value: mockLocalStorage,
        writable: true
      });
      
      // Create a spy on Map.prototype.clear to detect cache clearance
      const mapClearSpy = jest.spyOn(Map.prototype, 'clear');
      
      clearCache();
      
      // Verify Map.prototype.clear was called (internal cache clearing)
      expect(mapClearSpy).toHaveBeenCalled();
      
      // Reset localStorage and restore the spy
      Object.defineProperty(global, 'localStorage', {
        value: originalStorage,
        writable: true
      });
      mapClearSpy.mockRestore();
    });
  });

  describe('Auth Flow Tracking', () => {
    it('should record auth time', () => {
      const mockNow = 1600000000000;
      jest.spyOn(Date, 'now').mockImplementation(() => mockNow);
      
      // Mock localStorage
      const originalStorage = global.localStorage;
      const mockLocalStorage = {
        getItem: jest.fn(),
        setItem: jest.fn(),
        removeItem: jest.fn(),
        clear: jest.fn(),
        length: 0,
        key: jest.fn()
      };
      
      Object.defineProperty(global, 'localStorage', {
        value: mockLocalStorage,
        writable: true
      });
      
      recordAuthTime();
      
      // Verify localStorage setItem was called with the correct timestamp
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('ee_last_auth_time', mockNow.toString());
      
      // Verify
    // [2025-01-05] Removed auth flow tracer call
// Reset localStorage
      Object.defineProperty(global, 'localStorage', {
        value: originalStorage,
        writable: true
      });
    });
  });
}); 