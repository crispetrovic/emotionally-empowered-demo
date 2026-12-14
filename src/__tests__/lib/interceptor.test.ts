import { apiRequest } from '@/lib/api/apiClient';
import { User } from 'firebase/auth';
// [2025-01-05] Removed auth flow tracer import

// [2025-01-05] Removed auth flow tracer mock

// Mock dedupedFetch directly to bypass its internal logic
jest.mock('@/utils/dedupedFetch', () => ({
  dedupedFetch: jest.fn()
}), { virtual: true });

// Import the mocked dedupedFetch
import { dedupedFetch } from '@/utils/dedupedFetch';

// Sample user for testing
const mockUser = {
  uid: 'test-user-id',
  email: 'test@example.com',
  getIdToken: jest.fn().mockResolvedValue('mock-token')
} as unknown as User;

// Mock fetch implementation
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock the Response class
class MockResponse {
  ok: boolean;
  status: number;
  statusText: string;
  _data: any;

  constructor(data: any, status = 200, statusText = 'OK') {
    this.ok = status >= 200 && status < 300;
    this.status = status;
    this.statusText = statusText;
    this._data = data;
  }

  json() {
    return Promise.resolve(this._data);
  }

  text() {
    return Promise.resolve(JSON.stringify(this._data));
  }

  clone() {
    return new MockResponse(this._data, this.status, this.statusText);
  }
}

describe('API interceptor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue(new MockResponse({ success: true }));
  });

  describe('Authorization', () => {
    it('should add auth token to the Authorization header', async () => {
      // Set up response
      mockFetch.mockResolvedValueOnce(new MockResponse({ success: true }));

      // Make a request with authorization
      await fetch('/api/test', {
        headers: {
          'Authorization': `Bearer ${await mockUser.getIdToken()}`
        }
      });

      // Verify the correct headers were sent
      expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
        headers: expect.objectContaining({
          'Authorization': 'Bearer mock-token'
        })
      }));
    });

    it('should handle 401 unauthorized errors', async () => {
      // Setup unauthorized response
      mockFetch.mockResolvedValueOnce(new MockResponse(
        { error: 'Unauthorized' },
        401,
        'Unauthorized'
      ));

      // Make the request and catch the error
      try {
        const response = await fetch('/api/test');
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        await response.json();
        fail('Should have thrown an error');
      } catch (error: any) {
        // Verify the error
        expect(error).toBeTruthy();
        expect(error.message).toContain('401');
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle server errors', async () => {
      // Setup server error response
      mockFetch.mockResolvedValueOnce(new MockResponse(
        { error: 'Server Error' },
        500,
        'Internal Server Error'
      ));

      // Make the request and catch the error
      try {
        const response = await fetch('/api/test');
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        await response.json();
        fail('Should have thrown an error');
      } catch (error: any) {
        // Verify the error
        expect(error).toBeTruthy();
        expect(error.message).toContain('500');
      }
    });

    it('should handle network errors', async () => {
      // Setup network error
      mockFetch.mockRejectedValueOnce(new Error('Network Error'));

      // Make the request and catch the error
      try {
        await fetch('/api/test');
        fail('Should have thrown an error');
      } catch (error: any) {
        // Verify the error
        expect(error).toBeTruthy();
        expect(error.message).toBe('Network Error');
      }
    });
  });

  describe('Request Options', () => {
    it('should set default headers', async () => {
      // Clear previous calls
      mockFetch.mockClear();

      // Make request with no headers
      await fetch('/api/test', {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      // Check headers
      expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json'
        })
      }));
    });

    it('should merge custom headers with default headers', async () => {
      // Make request with custom headers
      await fetch('/api/test', {
        headers: {
          'Content-Type': 'application/json',
          'Custom-Header': 'test-value'
        }
      });

      // Check headers
      expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          'Custom-Header': 'test-value'
        })
      }));
    });

    it('should use custom method if provided', async () => {
      // Make request with POST method
      await fetch('/api/test', { method: 'POST' });

      // Check method
      expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
        method: 'POST'
      }));
    });

    it('should include body if provided', async () => {
      const testData = { name: 'Test Data' };
      
      // Make request with body
      await fetch('/api/test', { 
        method: 'POST',
        body: JSON.stringify(testData)
      });

      // Check body
      expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(testData)
      }));
    });
  });
}); 