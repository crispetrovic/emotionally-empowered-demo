import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
import { GET, POST } from '../route';

let mockVerifyIdToken: jest.Mock;
let mockCollection: jest.Mock;
let mockWhere: jest.Mock;
let mockGet: jest.Mock;
let mockDoc: jest.Mock;
let mockVerifyAuthToken: jest.Mock;
let mockGetUserByEmail: jest.Mock;

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((data, init) => ({
      status: init?.status || 200,
      json: async () => data,
    })),
  },
  NextRequest: jest.requireActual('next/server').NextRequest,
}));

// Updated mock to match the new firebase-admin structure
jest.mock('@/lib/firebase-admin', () => {
  return {
    __esModule: true,
    default: {
      auth: {
        verifyIdToken: (...args: any[]) => mockVerifyIdToken(...args),
        getUserByEmail: (...args: any[]) => mockGetUserByEmail(...args)
      },
      db: {
        collection: (...args: any[]) => mockCollection(...args)
      },
      verifyAuthToken: (...args: any[]) => mockVerifyAuthToken(...args)
    }
  };
});

// Import the mocked firebase-admin AFTER mocking
import firebaseAdmin from '@/lib/firebase-admin';

// Helper function to create a NextRequest
const createNextRequest = (url: string, headers?: Record<string, string>) => {
  const request = new NextRequest(url, {
    headers: new Headers(headers)
  });
  return request;
};

describe('/api/admin/check-lesson5-status', () => {
  beforeEach(() => {
    mockVerifyIdToken = jest.fn().mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id',
      isAdmin: true
    });
    mockVerifyAuthToken = jest.fn().mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id',
      isAdmin: true
    });
    mockGetUserByEmail = jest.fn().mockResolvedValue({
      uid: 'user-123',
      email: 'test@example.com',
      displayName: 'Test User',
      metadata: { creationTime: '2023-01-01T00:00:00Z' }
    });
    mockGet = jest.fn();
    mockWhere = jest.fn(() => ({ get: mockGet }));
    mockDoc = jest.fn(() => ({ get: mockGet }));
    mockCollection = jest.fn((name: string) => {
      if (name === 'users') {
        return { 
          where: mockWhere,
          doc: () => ({ get: mockGet })
        };
      } else if (name === 'userChallenges') {
        return { doc: mockDoc };
      } else if (name === 'entries') {
        return { where: mockWhere };
      }
      return {};
    });
    jest.clearAllMocks();
  });

  describe('GET', () => {
    it('should reject requests without authorization', async () => {
      const request = new NextRequest('http://localhost:3000/api/admin/check-lesson5-status', {
        method: 'GET'
      });
      const response = await GET(request);
      const data = await response.json();
      expect(response.status).toBe(401);
      expect(data).toEqual({ error: 'No authentication token provided' });
    });

    it('should reject unauthorized users', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({ email: 'notadmin@example.com', uid: 'test-user-id' });
      const request = new NextRequest('http://localhost:3000/api/admin/check-lesson5-status?email=test@example.com', {
        method: 'GET',
        headers: { 'authorization': 'Bearer test-token' }
      });
      const response = await GET(request);
      const data = await response.json();
      expect(response.status).toBe(403);
      expect(data).toEqual({ error: 'Unauthorized' });
    });

    it('should fetch users who completed lesson 5', async () => {
      // Mock user challenges document
      mockGet.mockResolvedValueOnce({ 
        exists: true, 
        data: () => ({ completions: [{ lessonId: '5', completedAt: '2023-01-01T00:00:00Z' }] })
      });

      // Mock user document
      mockGet.mockResolvedValueOnce({
        exists: true,
        data: () => ({ displayName: 'Test User' })
      });

      // Mock entries query
      mockGet.mockResolvedValueOnce({
        docs: [
          { data: () => ({ date: '2023-01-01T00:00:00Z' }) },
          { data: () => ({ timestamp: '2023-01-02T00:00:00Z' }) }
        ],
        forEach: function(callback: any) {
          this.docs.forEach(callback);
        }
      });

      const request = new NextRequest('http://localhost:3000/api/admin/check-lesson5-status?email=test@example.com', {
        method: 'GET',
        headers: { 'authorization': 'Bearer test-token' }
      });
      
      const response = await GET(request);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.user).toBeDefined();
      expect(data.user.email).toBe('test@example.com');
      expect(mockGetUserByEmail).toHaveBeenCalledWith('test@example.com');
    });

    it('should handle errors gracefully', async () => {
      mockGetUserByEmail.mockRejectedValueOnce(new Error('Unexpected error'));
      
      const request = new NextRequest('http://localhost:3000/api/admin/check-lesson5-status?email=test@example.com', {
        method: 'GET',
        headers: { 'authorization': 'Bearer test-token' }
      });
      
      const response = await GET(request);
      const data = await response.json();
      
      expect(response.status).toBe(500);
      expect(data.error).toBeDefined();
    });
  });

  describe('POST', () => {
    it('should reject requests without authorization', async () => {
      const request = new NextRequest('http://localhost:3000/api/admin/check-lesson5-status', {
        method: 'POST'
      });
      const response = await POST(request);
      const data = await response.json();
      expect(response.status).toBe(401);
      expect(data).toEqual({ error: 'No authentication token provided' });
    });

    it('should return needsFixing true if lesson 4 is completed but lesson 5 is not', async () => {
      mockGet.mockResolvedValueOnce({
        exists: true,
        data: () => ({ completions: [
          { lessonId: 4, completedAt: '2024-04-28T00:00:00Z', userId: 'test-user-id' }
        ] })
      });
      const request = new NextRequest('http://localhost:3000/api/admin/check-lesson5-status', {
        method: 'POST',
        headers: { 'authorization': 'Bearer test-token' }
      });
      (request as any).json = async () => ({});
      const response = await POST(request);
      const data = await response.json();
      expect(response.status).toBe(200);
      expect(data.needsFixing).toBe(true);
    });

    it('should return needsFixing false if both lessons are completed', async () => {
      mockGet.mockResolvedValueOnce({
        exists: true,
        data: () => ({ completions: [
          { lessonId: 4, completedAt: '2024-04-28T00:00:00Z', userId: 'test-user-id' },
          { lessonId: 5, completedAt: '2024-04-29T00:00:00Z', userId: 'test-user-id' }
        ] })
      });
      const request = new NextRequest('http://localhost:3000/api/admin/check-lesson5-status', {
        method: 'POST',
        headers: { 'authorization': 'Bearer test-token' }
      });
      (request as any).json = async () => ({});
      const response = await POST(request);
      const data = await response.json();
      expect(response.status).toBe(200);
      expect(data.needsFixing).toBe(false);
    });

    it('should handle errors gracefully', async () => {
      mockGet.mockRejectedValueOnce(new Error('Unexpected error'));
      const request = new NextRequest('http://localhost:3000/api/admin/check-lesson5-status', {
        method: 'POST',
        headers: { 'authorization': 'Bearer test-token' }
      });
      (request as any).json = async () => ({});
      const response = await POST(request);
      const data = await response.json();
      expect(response.status).toBe(500);
      expect(data.error).toBeDefined();
    });
  });
}); 