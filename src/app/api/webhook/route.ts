export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';

// Create a proxy endpoint for Stripe webhooks
export async function POST(request: NextRequest) {
  console.log("Webhook proxy received request");
  
  try {
    // Get the raw body first to preserve for signature verification
    const body = await request.text();
    const signature = request.headers.get('stripe-signature') || '';
    
    console.log("Forwarding webhook to Stripe handler, signature:", 
      signature ? signature.substring(0, 10) + '...' : 'missing');
    
    // Forward the request to our Stripe webhook handler
    // Make sure to use a clean string without quotes
    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://become.emotionally-empowered.com').replace(/['"]/g, '');
    console.log("Using base URL for webhook forwarding:", baseUrl);
    
    const response = await fetch(`${baseUrl}/api/stripe/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': signature,
      },
      body,
    });
    
    const result = await response.text();
    console.log(`Webhook forwarding result: ${response.status}`, 
      result.substring(0, 100) + (result.length > 100 ? '...' : ''));
    
    // Return the same status code and response
    return new Response(result, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error("Error in webhook proxy:", error);
    return NextResponse.json({ error: 'Webhook proxy error' }, { status: 500 });
  }
} 