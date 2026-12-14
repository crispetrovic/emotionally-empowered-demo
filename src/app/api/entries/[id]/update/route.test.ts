import { NextRequest } from 'next/server';
import { PUT } from './route';
import firebaseAdmin from '@/lib/firebase-admin';

// Mock Firebase Admin
jest.mock('@/lib/firebase-admin', () => ({
  auth: {
    verifySessionCookie: jest.fn(),
  },
  db: {
    doc: jest.fn(),
  },
}));

describe('PUT /api/entries/[id]/update', () => {
  const mockUserId = 'test-user-id';
  const mockEntryId = 'test-entry-id';
  const mockSessionCookie = 'mock-session-cookie';

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock session cookie verification
    (firebaseAdmin.auth.verifySessionCookie as jest.Mock).mockResolvedValue({ uid: mockUserId });
  });

  it('should return 401 if no session cookie is present', async () => {
    const request = new NextRequest('http://localhost/api/entries/123/update', {
      method: 'PUT',
    });

    const response = await PUT(request, { params: { id: mockEntryId } });
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'Not authenticated' });
  });

  it('should return 400 if empowerment plan is missing required fields', async () => {
    const request = new NextRequest('http://localhost/api/entries/123/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    Object.defineProperty(request, 'cookies', {
      get: () => new Map([['__session', { value: mockSessionCookie }]]),
    });

    const incompleteEmpowermentPlan = {
      empowermentPlan: {
        goal: 'test goal',
        // Missing other required fields
      },
    };

    jest.spyOn(request, 'json').mockResolvedValue(incompleteEmpowermentPlan);

    const response = await PUT(request, { params: { id: mockEntryId } });
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data).toEqual({ error: 'Missing required fields in empowerment plan' });
  });

  it('should successfully update an entry with empowerment plan', async () => {
    const mockEntryDoc = {
      exists: true,
      data: () => ({
        emotion: 'happy',
        timestamp: new Date().toISOString(),
      }),
    };

    const mockEntryRef = {
      get: jest.fn().mockResolvedValue(mockEntryDoc),
      update: jest.fn().mockResolvedValue(undefined),
    };

    (firebaseAdmin.db.doc as jest.Mock).mockReturnValue(mockEntryRef);

    const request = new NextRequest('http://localhost/api/entries/123/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    Object.defineProperty(request, 'cookies', {
      get: () => new Map([['__session', { value: mockSessionCookie }]]),
    });

    const validEmpowermentPlan = {
      empowermentPlan: {
        goal: 'test goal',
        strengths: 'test strengths',
        challenges: 'test challenges',
        resources: 'test resources',
        actionSteps: 'test action steps',
      },
    };

    jest.spyOn(request, 'json').mockResolvedValue(validEmpowermentPlan);

    const response = await PUT(request, { params: { id: mockEntryId } });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true });
    expect(mockEntryRef.update).toHaveBeenCalledWith({
      empowermentPlan: {
        ...validEmpowermentPlan.empowermentPlan,
        completedAt: expect.any(String),
      },
    });
  });

  it('should return 404 if entry is not found', async () => {
    const mockEntryDoc = {
      exists: false,
    };

    const mockEntryRef = {
      get: jest.fn().mockResolvedValue(mockEntryDoc),
    };

    (firebaseAdmin.db.doc as jest.Mock).mockReturnValue(mockEntryRef);

    const request = new NextRequest('http://localhost/api/entries/123/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    Object.defineProperty(request, 'cookies', {
      get: () => new Map([['__session', { value: mockSessionCookie }]]),
    });

    const validEmpowermentPlan = {
      empowermentPlan: {
        goal: 'test goal',
        strengths: 'test strengths',
        challenges: 'test challenges',
        resources: 'test resources',
        actionSteps: 'test action steps',
      },
    };

    jest.spyOn(request, 'json').mockResolvedValue(validEmpowermentPlan);

    const response = await PUT(request, { params: { id: mockEntryId } });
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data).toEqual({ error: 'Entry not found' });
  });
}); 