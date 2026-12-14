/**
 * [2025-05-18] Test webhook endpoint to debug authentication issues
 * This is a simplified endpoint that responds with a 200 OK status
 * without doing any signature verification or authentication checks.
 */

import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  // Log request details
  console.log('[TEST-WEBHOOK] Received request');
  console.log('[TEST-WEBHOOK] URL:', request.url);
  
  // Log headers
  const headerEntries: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    if (!key.includes('authorization') && !key.includes('cookie')) {
      headerEntries[key] = value;
    }
  });
  console.log('[TEST-WEBHOOK] Headers:', headerEntries);
  
  // Get the raw body
  const body = await request.text();
  console.log('[TEST-WEBHOOK] Body snippet:', body.substring(0, 100));
  console.log('[TEST-WEBHOOK] Body length:', body.length);
  
  // Try to parse as JSON
  try {
    const jsonBody = JSON.parse(body);
    console.log('[TEST-WEBHOOK] Body is valid JSON');
  } catch (e) {
    console.log('[TEST-WEBHOOK] Body is not valid JSON');
    
    // Check if body is HTML
    if (body.trim().startsWith('<!DOCTYPE html>') || body.trim().startsWith('<html>')) {
      console.log('[TEST-WEBHOOK] Body appears to be HTML');
    }
  }
  
  // Log environment
  console.log('[TEST-WEBHOOK] Environment:', process.env.NEXT_PUBLIC_APP_ENV || 'not set');
  
  // Always return success
  return NextResponse.json({ 
    received: true,
    timestamp: new Date().toISOString(),
    message: 'Test webhook received successfully',
    environment: process.env.NEXT_PUBLIC_APP_ENV || 'not set'
  });
}

export async function GET(request: NextRequest) {
  return NextResponse.json({ 
    status: 'ok',
    message: 'Test webhook endpoint is working',
    timestamp: new Date().toISOString(),
    environment: process.env.NEXT_PUBLIC_APP_ENV || 'not set'
  });
} 