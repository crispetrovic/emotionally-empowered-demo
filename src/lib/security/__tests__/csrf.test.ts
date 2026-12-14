import { NextRequest, NextResponse } from 'next/server';
import { validateCsrf, generateCsrfToken } from '../csrf';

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

describe('CSRF Protection', () => {
  it('generates a valid CSRF token', () => {
    const token = generateCsrfToken();
    expect(token).toBeTruthy();
    expect(typeof token).toBe('string');
    expect(token.length).toBe(64); // 32 bytes = 64 hex characters
  });

  it('validates matching CSRF tokens', async () => {
    const token = generateCsrfToken();
    const mockRequest = {
      cookies: {
        get: jest.fn().mockReturnValue({ value: token }),
      },
      headers: {
        get: jest.fn().mockReturnValue(token),
      },
    } as unknown as NextRequest;

    const result = await validateCsrf(mockRequest);
    expect(result).toBeUndefined();
  });

  it('rejects missing cookie token', async () => {
    const token = generateCsrfToken();
    const mockRequest = {
      cookies: {
        get: jest.fn().mockReturnValue(null),
      },
      headers: {
        get: jest.fn().mockReturnValue(token),
      },
    } as unknown as NextRequest;

    const result = await validateCsrf(mockRequest);
    expect(result?.status).toBe(403);
    expect(typeof result?.json).toBe('function');
  });

  it('rejects missing header token', async () => {
    const token = generateCsrfToken();
    const mockRequest = {
      cookies: {
        get: jest.fn().mockReturnValue({ value: token }),
      },
      headers: {
        get: jest.fn().mockReturnValue(null),
      },
    } as unknown as NextRequest;

    const result = await validateCsrf(mockRequest);
    expect(result?.status).toBe(403);
    expect(typeof result?.json).toBe('function');
  });

  it('rejects mismatched tokens', async () => {
    const token1 = generateCsrfToken();
    const token2 = generateCsrfToken();
    const mockRequest = {
      cookies: {
        get: jest.fn().mockReturnValue({ value: token1 }),
      },
      headers: {
        get: jest.fn().mockReturnValue(token2),
      },
    } as unknown as NextRequest;

    const result = await validateCsrf(mockRequest);
    expect(result?.status).toBe(403);
    expect(typeof result?.json).toBe('function');
  });
}); 