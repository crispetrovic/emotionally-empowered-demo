let mockVerifyIdToken: jest.Mock;
let mockCollection: jest.Mock;
let mockDoc: jest.Mock;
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

// [2024-06-09] Updated to use direct instance pattern per .cursorrules and .vercelbuild428
jest.mock('@/lib/firebase-admin', () => ({
  auth: {
    verifyIdToken: (...args: any[]) => mockVerifyIdToken(...args)
  },
  db: {
    collection: (...args: any[]) => mockCollection(...args)
  }
}));

describe('/api/admin/update-lesson-content', () => {
  beforeEach(() => {
    mockVerifyIdToken = jest.fn().mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id',
      isAdmin: true
    });
    mockUpdate = jest.fn().mockResolvedValue(undefined);
    mockDoc = jest.fn(() => ({
      update: mockUpdate
    }));
    mockCollection = jest.fn(() => ({
      doc: mockDoc
    }));
    jest.clearAllMocks();
  });

  it('should reject requests without authorization', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/update-lesson-content', {
      method: 'POST',
      body: JSON.stringify({ id: 1, title: 'Test Lesson' })
    });
    (request as any).json = async () => ({ id: 1, title: 'Test Lesson' });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'Unauthorized' });
  });

  it('should reject unauthorized users', async () => {
    mockVerifyIdToken.mockResolvedValueOnce({ email: 'notadmin@example.com', uid: 'test-user-id' });
    const request = new NextRequest('http://localhost:3000/api/admin/update-lesson-content', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' },
      body: JSON.stringify({ id: 1, title: 'Test Lesson' })
    });
    (request as any).json = async () => ({ id: 1, title: 'Test Lesson' });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(403);
    expect(data).toEqual({ error: 'Forbidden: Admin access required' });
  });

  it('should reject invalid lesson data', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/update-lesson-content', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' },
      body: JSON.stringify({ title: 'Test Lesson' }) // Missing id
    });
    (request as any).json = async () => ({ title: 'Test Lesson' });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(400);
    expect(data).toEqual({ error: 'Invalid lesson data' });
  });

  it('should update lesson content successfully', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/update-lesson-content', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' },
      body: JSON.stringify({ 
        id: 1, 
        title: 'Updated Lesson Title',
        content: 'Updated lesson content'
      })
    });
    (request as any).json = async () => ({ 
      id: 1, 
      title: 'Updated Lesson Title',
      content: 'Updated lesson content'
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe('Lesson updated successfully');
    expect(mockUpdate).toHaveBeenCalled();
  });

  it('should handle errors gracefully', async () => {
    mockUpdate.mockRejectedValueOnce(new Error('Unexpected error'));
    const request = new NextRequest('http://localhost:3000/api/admin/update-lesson-content', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' },
      body: JSON.stringify({ id: 1, title: 'Test Lesson' })
    });
    (request as any).json = async () => ({ id: 1, title: 'Test Lesson' });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(500);
    expect(data.error).toBeDefined();
  });
}); 