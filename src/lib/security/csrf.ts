import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export const generateCsrfToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

export async function validateCsrf(request: NextRequest) {
  const csrfCookie = request.cookies.get('csrf-token')?.value;
  const csrfHeader = request.headers.get('X-CSRF-Token');

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }
} 