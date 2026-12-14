let mockVerifyIdToken: jest.Mock;
let mockCollection: jest.Mock;
let mockGet: jest.Mock;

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

// [2024-06-09] Updated mocks to use direct instance pattern per .cursorrules and .vercelbuild428
jest.mock('@/lib/firebase-admin', () => ({
  auth: {
    verifyIdToken: (...args: any[]) => mockVerifyIdToken(...args)
  },
  db: {
    collection: (...args: any[]) => mockCollection(...args)
  }
}));

describe('/api/admin/lessons', () => {
  beforeEach(() => {
    mockVerifyIdToken = jest.fn().mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id'
    });
    mockGet = jest.fn();
    mockCollection = jest.fn(() => ({
      get: mockGet
    }));
    jest.clearAllMocks();
  });

  it('should reject requests without authorization', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/lessons', {
      method: 'GET'
    });
    const response = await GET(request);
    const data = await response.json();
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'No token provided' });
  });

  it('should fetch lessons successfully', async () => {
    mockGet.mockResolvedValueOnce({
      docs: [
        { id: '1', data: () => ({ title: 'Lesson 1', content: 'Content 1' }) },
        { id: '2', data: () => ({ title: 'Lesson 2', content: 'Content 2' }) }
      ]
    });
    const request = new NextRequest('http://localhost:3000/api/admin/lessons', {
      method: 'GET',
      headers: { 'authorization': 'Bearer test-token' }
    });
    const response = await GET(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.lessons).toHaveLength(2);
    expect(data.lessons[0]).toEqual({ id: '1', title: 'Lesson 1', content: 'Content 1' });
    expect(data.lessons[1]).toEqual({ id: '2', title: 'Lesson 2', content: 'Content 2' });
  });

  it('should handle errors gracefully', async () => {
    mockGet.mockRejectedValueOnce(new Error('Unexpected error'));
    const request = new NextRequest('http://localhost:3000/api/admin/lessons', {
      method: 'GET',
      headers: { 'authorization': 'Bearer test-token' }
    });
    const response = await GET(request);
    const data = await response.json();
    expect(response.status).toBe(500);
    expect(data.error).toBeDefined();
  });
}); 