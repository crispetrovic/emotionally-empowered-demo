let mockVerifyIdToken: jest.Mock;
let mockCollection: jest.Mock;
let mockDoc: jest.Mock;
let mockGet: jest.Mock;
let mockUpdate: jest.Mock;
let mockSet: jest.Mock;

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

// [2024-06-09] Updated to use direct instance pattern per .cursorrules and .vercelbuild428
jest.mock('@/lib/firebase-admin', () => ({
  auth: {
    verifyIdToken: (...args: any[]) => mockVerifyIdToken(...args)
  },
  db: {
    collection: (...args: any[]) => mockCollection(...args)
  }
}));

describe('/api/admin/reset-lesson-completions', () => {
  beforeEach(() => {
    mockVerifyIdToken = jest.fn().mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id',
      isAdmin: true
    });
    mockGet = jest.fn();
    mockUpdate = jest.fn().mockResolvedValue(undefined);
    mockSet = jest.fn().mockResolvedValue(undefined);
    mockDoc = jest.fn(() => ({
      get: mockGet,
      update: mockUpdate,
      set: mockSet
    }));
    mockCollection = jest.fn(() => ({
      doc: mockDoc
    }));
    jest.clearAllMocks();
  });

  it('should reject requests without authorization', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/reset-lesson-completions', {
      method: 'POST',
      body: JSON.stringify({ lessonId: 1 })
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'No token provided' });
  });

  it('should reject unauthorized users', async () => {
    mockVerifyIdToken.mockResolvedValueOnce({ 
      email: 'notadmin@example.com', 
      uid: 'test-user-id',
      isAdmin: false 
    });
    const request = new NextRequest('http://localhost:3000/api/admin/reset-lesson-completions', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' },
      body: JSON.stringify({ lessonId: 1 })
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(403);
    expect(data).toEqual({ error: 'Unauthorized' });
  });

  it('should reject invalid lesson ID', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/reset-lesson-completions', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' },
      body: JSON.stringify({ lessonId: 99 })
    });
    (request as any).json = async () => ({ lessonId: 99 });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(400);
    expect(data).toEqual({ error: 'Invalid lesson ID. Must be 1, 2, 3, 4, or 5.' });
  });

  it('should reset lesson completions successfully', async () => {
    mockGet.mockResolvedValueOnce({ exists: true, data: () => ({ completions: [{ lessonId: 1 }] }) });
    const mockUserGet = jest.fn().mockResolvedValue({ exists: true, data: () => ({ lastLessonCompleted: 1, totalChallengesCompleted: 1 }) });
    let getCallCount = 0;
    mockDoc = jest.fn(() => ({
      get: (...args: any[]) => {
        getCallCount++;
        return getCallCount === 1
          ? mockGet(...args)
          : mockUserGet(...args);
      },
      update: mockUpdate,
      set: mockSet
    }));
    mockCollection = jest.fn(() => ({
      doc: mockDoc
    }));
    const request = new NextRequest('http://localhost:3000/api/admin/reset-lesson-completions', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' },
      body: JSON.stringify({ lessonId: 1 })
    });
    (request as any).json = async () => ({ lessonId: 1 });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
  });

  it('should handle errors gracefully', async () => {
    mockGet.mockRejectedValueOnce(new Error('Unexpected error'));
    const request = new NextRequest('http://localhost:3000/api/admin/reset-lesson-completions', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' },
      body: JSON.stringify({ lessonId: 1 })
    });
    (request as any).json = async () => ({ lessonId: 1 });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(500);
    expect(data.error).toBeDefined();
  });
}); 