import { NextRequest } from 'next/server';
import { POST } from '../route';
import firebaseAdmin from '@/lib/firebase-admin';

let mockVerifyIdToken: jest.Mock;
let mockStripeCancel: jest.Mock;

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((data, init) => ({
      status: init?.status || 200,
      json: async () => data,
    })),
  },
  NextRequest: jest.requireActual('next/server').NextRequest,
}));

jest.mock('@/lib/firebase-admin', () => ({
  __esModule: true,
  default: {
    auth: {
      verifyIdToken: (...args: any[]) => mockVerifyIdToken(...args)
    }
  }
}));

jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    subscriptions: {
      cancel: (...args: any[]) => mockStripeCancel(...args)
    }
  }));
});

describe('/api/admin/cancel-subscription', () => {
  beforeEach(() => {
    mockVerifyIdToken = jest.fn().mockResolvedValue({
      email: 'admin@example.com',
      uid: 'test-user-id',
      isAdmin: true
    });
    mockStripeCancel = jest.fn();
    jest.clearAllMocks();
  });

  it('should reject requests without authorization', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/cancel-subscription', {
      method: 'POST'
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'No authentication token provided' });
  });

  it('should reject unauthorized users', async () => {
    mockVerifyIdToken.mockResolvedValueOnce({ email: 'notadmin@example.com', uid: 'test-user-id' });
    const request = new NextRequest('http://localhost:3000/api/admin/cancel-subscription', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    (request as any).json = async () => ({ subscriptionId: 'sub_123' });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(403);
    expect(data).toEqual({ error: 'Unauthorized' });
  });

  it('should reject requests without subscriptionId', async () => {
    const request = new NextRequest('http://localhost:3000/api/admin/cancel-subscription', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    (request as any).json = async () => ({});
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(400);
    expect(data).toEqual({ error: 'Subscription ID is required' });
  });

  it('should cancel subscription successfully', async () => {
    mockStripeCancel.mockResolvedValueOnce({ id: 'sub_123', status: 'canceled' });
    const request = new NextRequest('http://localhost:3000/api/admin/cancel-subscription', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    (request as any).json = async () => ({ subscriptionId: 'sub_123' });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.subscription).toEqual({ id: 'sub_123', status: 'canceled' });
  });

  it('should handle Stripe resource_missing as already cancelled', async () => {
    const error = new Error('Not found');
    (error as any).code = 'resource_missing';
    mockStripeCancel.mockRejectedValueOnce(error);
    const request = new NextRequest('http://localhost:3000/api/admin/cancel-subscription', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    (request as any).json = async () => ({ subscriptionId: 'sub_123' });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toMatch(/already cancelled|never existed/i);
  });

  it('should handle errors gracefully', async () => {
    mockStripeCancel.mockRejectedValueOnce(new Error('Unexpected error'));
    const request = new NextRequest('http://localhost:3000/api/admin/cancel-subscription', {
      method: 'POST',
      headers: { 'authorization': 'Bearer test-token' }
    });
    (request as any).json = async () => ({ subscriptionId: 'sub_123' });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(500);
    expect(data.error).toBeDefined();
  });
}); 