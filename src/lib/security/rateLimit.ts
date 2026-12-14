import { NextRequest, NextResponse } from 'next/server';

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_REQUESTS = 5; // 5 requests per window

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

export function rateLimit(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 
            request.headers.get('x-real-ip') || 
            request.headers.get('cf-connecting-ip') || 
            'unknown';
  const now = Date.now();

  // Clean up expired entries
  if (store[ip] && store[ip].resetTime <= now) {
    delete store[ip];
  }

  // Initialize or increment counter
  if (!store[ip]) {
    store[ip] = {
      count: 1,
      resetTime: now + WINDOW_MS,
    };
  } else {
    store[ip].count++;
  }

  // Check if limit exceeded
  if (store[ip].count > MAX_REQUESTS) {
    return NextResponse.json(
      { error: 'Too many requests, please try again later' },
      { status: 429 }
    );
  }

  return null;
} 