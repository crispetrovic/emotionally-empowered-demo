let mockVerifyIdToken: jest.Mock;
let mockCollection: jest.Mock;
let mockDoc: jest.Mock;
let mockGet: jest.Mock;
let mockSet: jest.Mock;
let mockWhere: jest.Mock;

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
import { GET } from '../route';

// [2024-06-09] Updated to use direct instance pattern per .cursorrules and .vercelbuild428
jest.mock('@/lib/firebase-admin', () => ({
  auth: {
    verifyIdToken: (...args: any[]) => mockVerifyIdToken(...args)
  },
  db: {
    collection: (...args: any[]) => mockCollection(...args)
  }
}));

describe('/api/fix-lesson4', () => {
  beforeEach(() => {
    mockVerifyIdToken = jest.fn().mockResolvedValue({
      uid: 'test-user-id'
    });
    mockGet = jest.fn();
    mockSet = jest.fn().mockResolvedValue(undefined);
    mockWhere = jest.fn(() => ({
      get: mockGet
    }));
    mockDoc = jest.fn(() => ({
      get: mockGet,
      set: mockSet
    }));
    mockCollection = jest.fn(() => ({
      doc: mockDoc,
      where: mockWhere
    }));
    jest.clearAllMocks();
  });

  it('should reject requests without authorization', async () => {
    const request = new NextRequest('http://localhost:3000/api/fix-lesson4');
    const response = await GET(request);
    const data = await response.json();
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'Unauthorized' });
  });

  it('should handle not enough unique entry dates', async () => {
    // Mock entries with only 5 unique dates
    mockGet.mockResolvedValueOnce({
      forEach: (callback: (doc: any) => void) => {
        const dates = [
          '2024-06-01',
          '2024-06-01', // duplicate
          '2024-06-02',
          '2024-06-03',
          '2024-06-04',
          '2024-06-05'
        ];
        dates.forEach(date => {
          callback({
            data: () => ({ date: date + 'T12:00:00Z' })
          });
        });
      }
    });

    const request = new NextRequest('http://localhost:3000/api/fix-lesson4', {
      headers: { 'authorization': 'Bearer test-token' }
    });
    const response = await GET(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Not enough unique entry dates for lesson 4 completion');
    expect(data.uniqueEntryDatesCount).toBe(5);
  });

  it('should handle existing lesson 4 completion', async () => {
    // Mock entries with enough unique dates
    mockGet.mockResolvedValueOnce({
      forEach: (callback: (doc: any) => void) => {
        const dates = Array.from({ length: 7 }, (_, i) => 
          `2024-06-${String(i + 1).padStart(2, '0')}T12:00:00Z`
        );
        dates.forEach(date => {
          callback({
            data: () => ({ date })
          });
        });
      }
    });

    // Mock existing lesson 4 completion
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({
        completions: [{ lessonId: '4', completedAt: '2024-06-01T12:00:00Z' }]
      })
    });

    const request = new NextRequest('http://localhost:3000/api/fix-lesson4', {
      headers: { 'authorization': 'Bearer test-token' }
    });
    const response = await GET(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.success).toBe(false);
    expect(data.message).toBe('Lesson 4 completion already exists');
  });

  it('should successfully add lesson 4 completion', async () => {
    // Mock entries with enough unique dates
    mockGet.mockResolvedValueOnce({
      forEach: (callback: (doc: any) => void) => {
        const dates = Array.from({ length: 7 }, (_, i) => 
          `2024-06-${String(i + 1).padStart(2, '0')}T12:00:00Z`
        );
        dates.forEach(date => {
          callback({
            data: () => ({ date })
          });
        });
      }
    });

    // Mock no existing lesson 4 completion
    mockGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({
        completions: []
      })
    });

    const request = new NextRequest('http://localhost:3000/api/fix-lesson4', {
      headers: { 'authorization': 'Bearer test-token' }
    });
    const response = await GET(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Lesson 4 completion added successfully');
    expect(data.completion.lessonId).toBe('4');
  });

  it('should handle errors gracefully', async () => {
    mockGet.mockRejectedValueOnce(new Error('Unexpected error'));
    const request = new NextRequest('http://localhost:3000/api/fix-lesson4', {
      headers: { 'authorization': 'Bearer test-token' }
    });
    const response = await GET(request);
    const data = await response.json();
    expect(response.status).toBe(500);
    expect(data.error).toBe('Failed to fix lesson 4 completion');
  });
}); 