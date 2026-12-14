let mockVerifyIdToken: jest.Mock;
let mockGet: jest.Mock;
let mockSet: jest.Mock;
let mockUpdate: jest.Mock;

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

// Mock with the new structure - using default export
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
            set: (...args: any[]) => mockSet(...args),
            update: (...args: any[]) => mockUpdate(...args)
          }))
        }))
      },
      verifyAuthToken: (...args: any[]) => mockVerifyIdToken(...args)
    }
  };
});

describe('/api/admin/reset-lessons', () => {
  beforeEach(() => {
    mockVerifyIdToken = jest.fn().mockResolvedValue({
      email: 'test@example.com',
      uid: 'test-user-id'
    });
    mockGet = jest.fn();
    mockSet = jest.fn();
    mockUpdate = jest.fn();
    jest.clearAllMocks();
  });

  it('should reject requests without authorization', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/reset-lessons', {
      method: 'POST'
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'No token provided' });
  });

  it('should reset lessons successfully when all documents exist', async () => {
    mockGet
      .mockResolvedValueOnce({ exists: true, data: () => ({ 
        completions: [
          { lessonId: '4', completedAt: '2024-06-09' },
          { lessonId: '5', completedAt: '2024-06-09' }
        ],
        latestCompletions: { '4': '2024-06-09', '5': '2024-06-09' }
      })})
      .mockResolvedValueOnce({ exists: true, data: () => ({
        lesson4Completed: true,
        lesson5Completed: true
      })});

    mockUpdate.mockResolvedValue(undefined);

    const request = new NextRequest('http://localhost:3000/api/admin/reset-lessons', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({
      success: true,
      message: 'Lessons 4 and 5 have been reset',
      removedCount: 2
    });

    expect(mockUpdate).toHaveBeenCalledTimes(2);
  });

  it('should handle non-existent documents gracefully', async () => {
    mockGet.mockResolvedValueOnce({ exists: false });

    const request = new NextRequest('http://localhost:3000/api/admin/reset-lessons', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({
      message: 'No user challenges found to reset'
    });

    expect(mockSet).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('should handle errors gracefully', async () => {
    mockGet.mockRejectedValueOnce(new Error('Database error'));

    const request = new NextRequest('http://localhost:3000/api/admin/reset-lessons', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data).toEqual({ error: 'Failed to reset lessons' });
  });
}); 