let mockVerifyIdToken: jest.Mock;
let mockGet: jest.Mock;
let mockSet: jest.Mock;
let mockWhere: jest.Mock;
let mockAdd: jest.Mock;
let mockUpdate: jest.Mock;
let mockGetForWhere: jest.Mock;
let mockWhereChain: any;
let mockVerifyAuthToken: jest.Mock;

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((data, init) => ({
      status: init?.status || 200,
      json: async () => data,
    })),
  },
  NextRequest: jest.requireActual('next/server').NextRequest,
}));

// Initialize the mocks before they're used
beforeAll(() => {
  mockVerifyIdToken = jest.fn();
  mockVerifyAuthToken = jest.fn();
  mockGet = jest.fn();
  mockSet = jest.fn();
  mockUpdate = jest.fn();
  mockAdd = jest.fn();
  mockGetForWhere = jest.fn();
  mockWhere = jest.fn();
  mockWhereChain = {
    where: jest.fn().mockReturnThis(),
    get: jest.fn()
  };
});

import { NextRequest } from 'next/server';
import { POST } from '../route';

// Updated to use the new firebase-admin structure with default export
jest.mock('@/lib/firebase-admin', () => {
  return {
    __esModule: true,
    default: {
      auth: {
        verifyIdToken: (...args: any[]) => mockVerifyIdToken(...args)
      },
      db: {
        collection: jest.fn((collectionName) => {
          const collectionObj = {
            doc: jest.fn(() => ({
              get: mockGet,
              set: mockSet,
              update: mockUpdate
            })),
            where: mockWhere,
            add: mockAdd
          };
          return collectionObj;
        })
      },
      verifyAuthToken: (...args: any[]) => mockVerifyAuthToken(...args)
    }
  };
});

describe('/api/admin/force-unlock-lesson5', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Set up default auth verification
    mockVerifyIdToken.mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id',
      isAdmin: true
    });
    
    mockVerifyAuthToken.mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id',
      isAdmin: true
    });
    
    // Reset all mocks
    mockGet.mockReset();
    mockSet.mockReset();
    mockUpdate.mockReset();
    mockAdd.mockReset();
    mockWhere.mockReset();
    
    // Set up the `where` chain for legacy queries
    mockWhereChain.get.mockReset();
    mockWhere.mockReturnValue(mockWhereChain);
  });

  it('should reject requests without authorization', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/force-unlock-lesson5', {
      method: 'POST'
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'No authentication token provided' });
  });

  it('should return 404 if user challenges not found', async () => {
    // Mock unified document doesn't exist
    mockGet.mockResolvedValueOnce({ exists: false });
    
    // Mock legacy query returns empty results
    mockWhereChain.get.mockResolvedValueOnce({ 
      empty: true,
      docs: []
    });
    
    const request = new NextRequest('http://localhost:3000/api/admin/force-unlock-lesson5', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    
    // Add mock JSON body
    (request as any).json = jest.fn().mockResolvedValue({ userId: 'test-user-id' });
    
    const response = await POST(request);
    const data = await response.json();
    
    expect(response.status).toBe(404);
    expect(data).toEqual({ error: 'No lesson completions found' });
  });

  it('should return 400 if lesson 4 is not completed', async () => {
    // Mock unified document exists but lesson 4 is not completed
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({ completions: [{ lessonId: '1' }, { lessonId: '2' }] })
    });
    
    // Set up second mock for user document (not used in this test but needed for code path)
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({ displayName: 'Test User' })
    });
    
    const request = new NextRequest('http://localhost:3000/api/admin/force-unlock-lesson5', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    
    // Add mock JSON body
    (request as any).json = jest.fn().mockResolvedValue({ userId: 'test-user-id' });
    
    const response = await POST(request);
    const data = await response.json();
    
    expect(response.status).toBe(400);
    expect(data).toEqual({ error: 'Lesson 4 must be completed first' });
  });

  it('should unlock lesson 5 successfully', async () => {
    // Mock unified document with lesson 4 completed
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({ 
        completions: [
          { lessonId: '4', completedAt: '2024-06-09T00:00:00Z', completionType: 'standard' }
        ]
      })
    });
    
    // Mock user document fetch
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({ displayName: 'Test User' })
    });
    
    // Mock the update operations
    mockUpdate.mockResolvedValueOnce(undefined);
    mockSet.mockResolvedValueOnce(undefined);
    
    const request = new NextRequest('http://localhost:3000/api/admin/force-unlock-lesson5', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    
    // Add mock JSON body
    (request as any).json = jest.fn().mockResolvedValue({ userId: 'test-user-id' });
    
    const response = await POST(request);
    const data = await response.json();
    
    expect(response.status).toBe(200);
    expect(data).toEqual({ 
      success: true,
      message: 'Lesson 5 has been unlocked!'
    });
    expect(mockUpdate).toHaveBeenCalled();
  });

  it('should return 500 on unexpected error', async () => {
    // Mock an error during document fetch
    mockGet.mockRejectedValueOnce(new Error('Unexpected error'));
    
    const request = new NextRequest('http://localhost:3000/api/admin/force-unlock-lesson5', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    
    // Add mock JSON body
    (request as any).json = jest.fn().mockResolvedValue({ userId: 'test-user-id' });
    
    const response = await POST(request);
    const data = await response.json();
    
    expect(response.status).toBe(500);
    expect(data.error).toBe('Failed to force unlock lesson 5');
  });
}); 