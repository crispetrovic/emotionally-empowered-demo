// Mock Next.js server components
jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((data, init) => ({
      status: init?.status || 200,
      json: async () => data,
    })),
  },
  NextRequest: jest.requireActual('next/server').NextRequest,
}));

// Mock the firebaseAdmin module - we won't need to use this in this test
jest.mock('@/lib/firebase-admin', () => ({}));

// Import NextRequest for the test
import { NextRequest } from 'next/server';

describe('/api/admin/find-user-by-email', () => {
  it('should reject requests without authorization', async () => {
    // Load the handler inside the test
    const { GET } = require('../route');
    
    const request = new NextRequest('http://localhost:3000/api/admin/find-user-by-email?email=test@example.com', {
      method: 'GET'
    });
    
    const response = await GET(request);
    const data = await response.json();
    
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'No token provided' });
  });
}); 