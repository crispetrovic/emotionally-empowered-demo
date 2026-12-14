import '@testing-library/jest-dom';
import firebaseAdmin from '@/lib/firebase-admin';
import { Auth } from 'firebase-admin/auth';
import { Firestore } from 'firebase-admin/firestore';

let mockVerifyIdToken: jest.Mock;
let mockCollection: jest.Mock;
let mockDoc: jest.Mock;
let mockSet: jest.Mock;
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

// Mock process.env for environment checks
jest.mock('process', () => ({
  ...jest.requireActual('process'),
  env: {
    ...process.env,
    NODE_ENV: 'development'
  }
}));

import { NextRequest } from 'next/server';
import { POST } from '../route';

// [2024-06-09] Updated mocks to use direct instance pattern per .cursorrules and .vercelbuild428
jest.mock('@/lib/firebase-admin', () => ({
  auth: {
    verifyIdToken: (...args: any[]) => mockVerifyIdToken(...args)
  },
  db: {
    collection: (...args: any[]) => mockCollection(...args)
  }
}));

describe('/api/admin/initialize-lessons', () => {
  beforeEach(() => {
    mockVerifyIdToken = jest.fn().mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id',
      isAdmin: true
    });
    mockCollection = jest.fn(() => ({
      doc: mockDoc,
      get: mockGet
    }));
    mockDoc = jest.fn(() => ({
      set: mockSet
    }));
    mockSet = jest.fn().mockResolvedValue(undefined);
    mockGet = jest.fn().mockResolvedValue({ empty: false, docs: [] });
    jest.clearAllMocks();
  });

  it('should reject requests without authorization', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/initialize-lessons', {
      method: 'POST'
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'No token provided' });
  });

  it('should initialize lessons successfully', async () => {
    // Simulate Firestore returning an empty lessons collection (so initialization proceeds)
    mockGet.mockResolvedValueOnce({ 
      empty: true, 
      docs: [],
      size: 0
    });
    
    // Mock successful writes to Firestore
    mockSet.mockResolvedValueOnce(undefined);
    
    const request = new NextRequest('http://localhost:3000/api/admin/initialize-lessons', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    
    const response = await POST(request);
    const data = await response.json();
    
    expect(response.status).toBe(200);
    expect(data.status).toBe('success');
  });

  it('should handle errors gracefully', async () => {
    mockGet.mockRejectedValueOnce(new Error('Unexpected error'));
    const request = new NextRequest('http://localhost:3000/api/admin/initialize-lessons', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(500);
    expect(data.error).toBeDefined();
  });
}); 