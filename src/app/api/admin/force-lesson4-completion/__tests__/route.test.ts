let mockVerifyIdToken: jest.Mock;
let mockGet: jest.Mock;
let mockUpdate: jest.Mock;
let mockSet: jest.Mock;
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

import { NextRequest } from 'next/server';
import { POST } from '../route';

// Updated to use the new firebase-admin structure
jest.mock('@/lib/firebase-admin', () => {
  return {
    __esModule: true,
    default: {
      auth: {
        verifyIdToken: (...args: any[]) => mockVerifyIdToken(...args)
      },
      db: {
        collection: jest.fn(() => ({
          doc: jest.fn(() => ({
            get: (...args: any[]) => mockGet(...args),
            update: (...args: any[]) => mockUpdate(...args),
            set: (...args: any[]) => mockSet(...args)
          }))
        }))
      },
      verifyAuthToken: (...args: any[]) => mockVerifyAuthToken(...args)
    }
  };
});

describe('/api/admin/force-lesson4-completion', () => {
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
    mockGet = jest.fn();
    mockUpdate = jest.fn();
    mockSet = jest.fn();
    jest.clearAllMocks();
  });

  it('should reject requests without authorization', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/force-lesson4-completion', {
      method: 'POST'
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'No authentication token provided' });
  });

  it('should return 404 if user challenges not found', async () => {
    mockGet.mockResolvedValueOnce({ exists: false });
    const request = new NextRequest('http://localhost:3000/api/admin/force-lesson4-completion', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    // Add mock JSON body
    (request as any).json = jest.fn().mockResolvedValue({ userId: 'test-user-id' });
    
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(404);
    expect(data).toEqual({ error: 'User challenges not found' });
  });

  it('should return 404 if user challenges data is empty', async () => {
    mockGet.mockResolvedValueOnce({ exists: true, data: () => undefined });
    const request = new NextRequest('http://localhost:3000/api/admin/force-lesson4-completion', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    // Add mock JSON body
    (request as any).json = jest.fn().mockResolvedValue({ userId: 'test-user-id' });
    
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(404);
    expect(data).toEqual({ error: 'User challenges data is empty' });
  });

  it('should force lesson 4 completion successfully', async () => {
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({ completions: [{ lessonId: 1 }, { lessonId: 2 }] })
    });
    mockUpdate.mockResolvedValueOnce(undefined);
    mockSet.mockResolvedValueOnce(undefined);
    const request = new NextRequest('http://localhost:3000/api/admin/force-lesson4-completion', {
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
      message: 'Lesson 4 completion added successfully'
    });
    expect(mockUpdate).toHaveBeenCalled();
    expect(mockSet).not.toHaveBeenCalled(); // Since the document exists
  });

  it('should return 500 on unexpected error', async () => {
    mockGet.mockRejectedValueOnce(new Error('Unexpected error'));
    const request = new NextRequest('http://localhost:3000/api/admin/force-lesson4-completion', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    // Add mock JSON body
    (request as any).json = jest.fn().mockResolvedValue({ userId: 'test-user-id' });
    
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(500);
    expect(data.error).toBe('Failed to force lesson 4 completion');
  });
}); 