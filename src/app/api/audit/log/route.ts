import { NextRequest, NextResponse } from 'next/server';
import { validateCsrf } from '@/lib/security/csrf';
import { rateLimit } from '@/lib/security/rateLimit';

export async function POST(request: NextRequest) {
  // Validate CSRF token
  const csrfValidation = await validateCsrf(request);
  if (csrfValidation) return csrfValidation;

  // Apply rate limiting
  const rateLimitResponse = rateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const auditEvent = await request.json();
    
    // Here you would typically store the audit event in a database
    // For now, we'll just log it to console in a structured way
    console.log('AUDIT EVENT:', JSON.stringify(auditEvent, null, 2));
    
    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Error processing audit event:', error);
    return NextResponse.json(
      { error: 'Failed to process audit event' },
      { status: 500 }
    );
  }
} 