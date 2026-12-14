import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '../rateLimit';

jest.useFakeTimers();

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

// Helper function to create mock request with proper headers
const createMockRequest = (ip?: string): NextRequest => {
  return {
    headers: {
      get: jest.fn((headerName: string) => {
        if (ip && headerName === 'x-forwarded-for') {
          return ip;
        }
        return null;
      }),
    },
  } as unknown as NextRequest;
};

describe('Rate Limiting', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('allows requests within limit', () => {
    const mockRequest = createMockRequest('127.0.0.1');

    // Make 5 requests (within limit)
    for (let i = 0; i < 5; i++) {
      const result = rateLimit(mockRequest);
      expect(result).toBeNull();
    }
  });

  it('blocks requests over limit', () => {
    const mockRequest = createMockRequest('127.0.0.1');

    // Make 5 requests (at limit)
    for (let i = 0; i < 5; i++) {
      rateLimit(mockRequest);
    }

    // Make one more request (over limit)
    const result = rateLimit(mockRequest);
    expect(result?.status).toBe(429);
    expect(typeof result?.json).toBe('function');
  });

  it('resets limit after window expires', () => {
    const mockRequest = createMockRequest('127.0.0.1');

    // Make 5 requests
    for (let i = 0; i < 5; i++) {
      rateLimit(mockRequest);
    }

    // Advance time past window
    jest.advanceTimersByTime(15 * 60 * 1000 + 1);

    // Should be able to make requests again
    const result = rateLimit(mockRequest);
    expect(result).toBeNull();
  });

  it('handles missing IP address', () => {
    const mockRequest = createMockRequest(); // No IP provided

    // Make 5 requests
    for (let i = 0; i < 5; i++) {
      const result = rateLimit(mockRequest);
      expect(result).toBeNull();
    }

    // Make one more request (over limit)
    const result = rateLimit(mockRequest);
    expect(result?.status).toBe(429);
    expect(typeof result?.json).toBe('function');
  });

  it('tracks different IPs separately', () => {
    const request1 = createMockRequest('127.0.0.1');
    const request2 = createMockRequest('127.0.0.2');

    // Make 5 requests from first IP
    for (let i = 0; i < 5; i++) {
      rateLimit(request1);
    }

    // Should still allow requests from second IP
    const result = rateLimit(request2);
    expect(result).toBeNull();
  });
}); 