import { NextRequest } from 'next/server';
import { POST } from '@/app/api/admin/reset-entries/route';

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((data, init) => ({
      status: init?.status || 200,
      json: async () => data,
    })),
    // You can add other NextResponse methods if needed
  },
  NextRequest: jest.requireActual('next/server').NextRequest,
}));

// Mock Firebase Admin modules
jest.mock('@/lib/firebase-admin', () => ({
  auth: {
    verifyIdToken: jest.fn().mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id',
      isAdmin: true
    })
  },
  db: {
    collection: jest.fn().mockReturnThis(),
    doc: jest.fn().mockReturnThis(),
    batch: jest.fn(() => ({
      delete: jest.fn(),
      update: jest.fn(),
      commit: jest.fn().mockResolvedValue(undefined)
    })),
    get: jest.fn().mockResolvedValue({
      size: 2,
      docs: [
        { ref: { id: 'doc1' } },
        { ref: { id: 'doc2' } }
      ]
    })
  }
}));

describe('/api/admin/reset-entries', () => {
  const mockRequest = new NextRequest('http://localhost:3000/api/admin/reset-entries', {
    method: 'POST',
    headers: {
      'authorization': 'Bearer test-token'
    }
  });

  it('should successfully reset entries for an admin user', async () => {
    const response = await POST(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({
      success: true,
      message: 'Successfully reset all entries (2 deleted)',
      deletedEntries: 2
    });
  });

  it('should reject requests without authorization', async () => {
    const requestWithoutAuth = new NextRequest('http://localhost:3000/api/admin/reset-entries', {
      method: 'POST'
    });

    const response = await POST(requestWithoutAuth);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'No token provided' });
  });
}); 