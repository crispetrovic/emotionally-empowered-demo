import { NextRequest } from 'next/server';
import { POST } from '../../app/api/admin/send-notification/route';
import { GET } from '../../app/api/notifications/track-click/route';

// Mock NextResponse
jest.mock('next/server', () => ({
  ...jest.requireActual('next/server'),
  NextResponse: {
    json: jest.fn((data: any, options?: { status?: number }) => ({
      json: () => Promise.resolve(data),
      status: options?.status || 200
    })),
    redirect: jest.fn((url: string, status?: number) => ({
      headers: { get: () => url },
      status: status || 307
    }))
  }
}));
import firebaseAdmin from '../../lib/firebase-admin';

// Mock Firebase Admin
jest.mock('../../lib/firebase-admin', () => ({
  auth: {
    verifyIdToken: jest.fn()
  },
  db: {
    collection: jest.fn()
  }
}));

// Mock Firebase Messaging
jest.mock('firebase-admin/messaging', () => ({
  getMessaging: jest.fn()
}));

// Mock Logger
jest.mock('../../utils/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn()
}));

describe('Manual Push Notifications API', () => {
  const mockAuth = firebaseAdmin.auth as jest.Mocked<typeof firebaseAdmin.auth>;
  const mockDb = firebaseAdmin.db as jest.Mocked<typeof firebaseAdmin.db>;
  
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/admin/send-notification', () => {
    const mockRequest = (body: any, authToken?: string) => {
      const headers = new Map();
      if (authToken) {
        headers.set('authorization', `Bearer ${authToken}`);
      }
      
      return {
        headers: {
          get: (key: string) => headers.get(key) || null
        },
        json: () => Promise.resolve(body)
      } as unknown as NextRequest;
    };

    it('should reject request without authorization header', async () => {
      // Arrange
      const request = mockRequest({ title: 'Test', message: 'Test message' });

      // Act
      const response = await POST(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Authorization header required');
    });

    it('should reject request with invalid Firebase token', async () => {
      // Arrange
      const request = mockRequest({ title: 'Test', message: 'Test message' }, 'invalid-token');
      mockAuth.verifyIdToken.mockRejectedValue(new Error('Invalid token'));

      // Act
      const response = await POST(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Invalid authentication token');
    });

    it('should reject request from non-admin user', async () => {
      // Arrange
      const request = mockRequest({ title: 'Test', message: 'Test message' }, 'valid-token');
      mockAuth.verifyIdToken.mockResolvedValue({ uid: 'user123' } as any);
      
      const mockUserDoc = {
        exists: true,
        data: () => ({ isAdmin: false })
      };
      const mockUserRef = { get: () => Promise.resolve(mockUserDoc) };
      mockDb.collection.mockReturnValue({ doc: () => mockUserRef } as any);

      // Act
      const response = await POST(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(403);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Admin access required');
    });

    it('should reject request with invalid input', async () => {
      // Arrange
      const request = mockRequest({ title: '', message: 'Test message' }, 'valid-token');
      mockAuth.verifyIdToken.mockResolvedValue({ uid: 'admin123' } as any);
      
      const mockUserDoc = {
        exists: true,
        data: () => ({ isAdmin: true })
      };
      const mockUserRef = { get: () => Promise.resolve(mockUserDoc) };
      mockDb.collection.mockReturnValue({ doc: () => mockUserRef } as any);

      // Act
      const response = await POST(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Valid title and message required');
    });

    it('should reject request with content too long', async () => {
      // Arrange
      const longTitle = 'A'.repeat(101);
      const request = mockRequest({ title: longTitle, message: 'Test message' }, 'valid-token');
      mockAuth.verifyIdToken.mockResolvedValue({ uid: 'admin123' } as any);
      
      const mockUserDoc = {
        exists: true,
        data: () => ({ isAdmin: true })
      };
      const mockUserRef = { get: () => Promise.resolve(mockUserDoc) };
      mockDb.collection.mockReturnValue({ doc: () => mockUserRef } as any);

      // Act
      const response = await POST(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Title must be ≤100 chars, message must be ≤500 chars');
    });

    it('should successfully send notification to users with FCM tokens', async () => {
      // Arrange
      const { getMessaging } = await import('firebase-admin/messaging');
      const mockMessaging = {
        sendEach: jest.fn().mockResolvedValue({
          successCount: 2,
          failureCount: 0,
          responses: [
            { success: true },
            { success: true }
          ]
        })
      };
      (getMessaging as jest.Mock).mockReturnValue(mockMessaging);

      const request = mockRequest({ title: 'Test Title', message: 'Test message' }, 'valid-token');
      mockAuth.verifyIdToken.mockResolvedValue({ uid: 'admin123' } as any);
      
      const mockUserDoc = {
        exists: true,
        data: () => ({ isAdmin: true })
      };
      const mockUserRef = { get: () => Promise.resolve(mockUserDoc) };

      // Mock users with FCM tokens
      const mockUsersSnapshot = {
        empty: false,
        size: 2,
        forEach: (callback: any) => {
          const users = [
            {
              id: 'user1',
              data: () => ({
                fcmTokens: [{ token: 'token1', deviceType: 'web', deviceId: 'device1' }],
                email: 'user1@example.com',
                notificationPreferences: { enabled: true }
              })
            },
            {
              id: 'user2', 
              data: () => ({
                fcmTokens: [{ token: 'token2', deviceType: 'mobile', deviceId: 'device2' }],
                email: 'user2@example.com',
                notificationPreferences: { enabled: true }
              })
            }
          ];
          users.forEach(callback);
        }
      };

      const mockTrackingRef = {
        set: jest.fn().mockResolvedValue(undefined)
      };

      mockDb.collection.mockImplementation((collection: string) => {
        if (collection === 'users') {
          return {
            doc: () => mockUserRef,
            get: () => Promise.resolve(mockUsersSnapshot)
          } as any;
        } else if (collection === 'notificationTracking') {
          return {
            doc: () => mockTrackingRef
          } as any;
        }
        return {} as any;
      });

      // Act
      const response = await POST(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.sentCount).toBe(2);
      expect(data.failedCount).toBe(0);
      expect(mockMessaging.sendEach).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            token: 'token1',
            data: expect.objectContaining({
              type: 'admin_manual',
              userId: 'user1',
              userEmail: 'user1@example.com'
            })
          }),
          expect.objectContaining({
            token: 'token2',
            data: expect.objectContaining({
              type: 'admin_manual',
              userId: 'user2',
              userEmail: 'user2@example.com'
            })
          })
        ])
      );
    });

    it('should handle users without FCM tokens', async () => {
      // Arrange
      const request = mockRequest({ title: 'Test Title', message: 'Test message' }, 'valid-token');
      mockAuth.verifyIdToken.mockResolvedValue({ uid: 'admin123' } as any);
      
      const mockUserDoc = {
        exists: true,
        data: () => ({ isAdmin: true })
      };
      const mockUserRef = { get: () => Promise.resolve(mockUserDoc) };

      // Mock users without FCM tokens
      const mockUsersSnapshot = {
        empty: false,
        size: 1,
        forEach: (callback: any) => {
          const users = [
            {
              id: 'user1',
              data: () => ({
                email: 'user1@example.com',
                notificationPreferences: { enabled: true }
                // No fcmTokens
              })
            }
          ];
          users.forEach(callback);
        }
      };

      mockDb.collection.mockImplementation((collection: string) => {
        if (collection === 'users') {
          return {
            doc: () => mockUserRef,
            get: () => Promise.resolve(mockUsersSnapshot)
          } as any;
        }
        return {} as any;
      });

      // Act
      const response = await POST(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.sentCount).toBe(0);
      expect(data.failedCount).toBe(0);
      expect(data.message).toBe('No valid FCM tokens found');
    });

    it('should skip users with notifications disabled', async () => {
      // Arrange
      const request = mockRequest({ title: 'Test Title', message: 'Test message' }, 'valid-token');
      mockAuth.verifyIdToken.mockResolvedValue({ uid: 'admin123' } as any);
      
      const mockUserDoc = {
        exists: true,
        data: () => ({ isAdmin: true })
      };
      const mockUserRef = { get: () => Promise.resolve(mockUserDoc) };

      // Mock users with notifications disabled
      const mockUsersSnapshot = {
        empty: false,
        size: 1,
        forEach: (callback: any) => {
          const users = [
            {
              id: 'user1',
              data: () => ({
                fcmTokens: [{ token: 'token1', deviceType: 'web', deviceId: 'device1' }],
                email: 'user1@example.com',
                notificationPreferences: { enabled: false } // Disabled
              })
            }
          ];
          users.forEach(callback);
        }
      };

      mockDb.collection.mockImplementation((collection: string) => {
        if (collection === 'users') {
          return {
            doc: () => mockUserRef,
            get: () => Promise.resolve(mockUsersSnapshot)
          } as any;
        }
        return {} as any;
      });

      // Act
      const response = await POST(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.sentCount).toBe(0);
      expect(data.failedCount).toBe(0);
      expect(data.message).toBe('No valid FCM tokens found');
    });
  });

  describe('GET /api/notifications/track-click', () => {
    const mockRequest = (searchParams: { [key: string]: string }, headers: { [key: string]: string } = {}) => {
      const url = new URL('https://example.com/api/notifications/track-click');
      Object.entries(searchParams).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });

      const headerMap = new Map(Object.entries(headers));
      
      return {
        url: url.toString(),
        headers: {
          get: (key: string) => headerMap.get(key) || null
        }
      } as unknown as NextRequest;
    };

    it('should reject request without notification ID', async () => {
      // Arrange
      const request = mockRequest({});

      // Act
      const response = await GET(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(response.json()).resolves.toMatchObject({
        success: false,
        error: expect.stringContaining('required')
      });
    });

    it('should track click and redirect to home with user ID from URL', async () => {
      // Arrange
      const request = mockRequest(
        { id: 'notification123', uid: 'user123', email: 'user@example.com' },
        { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)' }
      );

      const mockTrackingDoc = {
        exists: true,
        data: () => ({
          clickCount: 1,
          clickDetails: []
        })
      };
      const mockTrackingRef = {
        get: () => Promise.resolve(mockTrackingDoc),
        update: jest.fn().mockResolvedValue(undefined)
      };

      mockDb.collection.mockReturnValue({
        doc: () => mockTrackingRef
      } as any);

      // Act
      const response = await GET(request);

      // Assert
              expect(response.status).toBe(307); // Redirect
        expect(String(response.headers.get('location'))).toContain('home');
      expect(mockTrackingRef.update).toHaveBeenCalledWith(
        expect.objectContaining({
          clickCount: 2,
          lastClickedAt: expect.any(Date),
          updatedAt: expect.any(Date),
          clickDetails: expect.arrayContaining([
            expect.objectContaining({
              userId: 'user123',
              userEmail: 'user@example.com',
              userSource: 'notification_payload',
              platform: 'iOS'
            })
          ])
        })
      );
    });

    it('should handle click tracking with auth token', async () => {
      // Arrange
      const request = mockRequest(
        { id: 'notification123' },
        { 
          'authorization': 'Bearer valid-token',
          'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' 
        }
      );

      // Mock auth token verification
      const mockFirebaseAdmin = {
        auth: {
          verifyIdToken: jest.fn().mockResolvedValue({
            uid: 'auth-user123',
            email: 'auth-user@example.com'
          })
        }
      };

      jest.doMock('../../lib/firebase-admin', () => ({
        default: mockFirebaseAdmin
      }));

      const mockTrackingDoc = {
        exists: true,
        data: () => ({
          clickCount: 0,
          clickDetails: []
        })
      };
      const mockTrackingRef = {
        get: () => Promise.resolve(mockTrackingDoc),
        update: jest.fn().mockResolvedValue(undefined)
      };

      mockDb.collection.mockReturnValue({
        doc: () => mockTrackingRef
      } as any);

      // Act
      const response = await GET(request);

      // Assert
      expect(response.status).toBe(307); // Redirect
      expect(mockTrackingRef.update).toHaveBeenCalledWith(
        expect.objectContaining({
          clickCount: 1,
          clickDetails: expect.arrayContaining([
            expect.objectContaining({
              userId: 'admin123',
              userEmail: null,
              userSource: 'auth_token',
              platform: 'Web'
            })
          ])
        })
      );
    });

    it('should handle click tracking without user identification', async () => {
      // Arrange
      const request = mockRequest(
        { id: 'notification123' },
        { 'user-agent': 'Mozilla/5.0 (Android 12)' }
      );

      const mockTrackingDoc = {
        exists: true,
        data: () => ({
          clickCount: 5,
          clickDetails: []
        })
      };
      const mockTrackingRef = {
        get: () => Promise.resolve(mockTrackingDoc),
        update: jest.fn().mockResolvedValue(undefined)
      };

      mockDb.collection.mockReturnValue({
        doc: () => mockTrackingRef
      } as any);

      // Act
      const response = await GET(request);

      // Assert
      expect(response.status).toBe(307); // Redirect
      expect(mockTrackingRef.update).toHaveBeenCalledWith(
        expect.objectContaining({
          clickCount: 6,
          clickDetails: expect.arrayContaining([
            expect.objectContaining({
              userId: null,
              userEmail: null,
              userSource: 'none',
              platform: 'Android'
            })
          ])
        })
      );
    });

    it('should redirect to home even if tracking record not found', async () => {
      // Arrange
      const request = mockRequest({ id: 'non-existent' });

      const mockTrackingDoc = {
        exists: false,
        data: () => null
      };
      const mockTrackingRef = {
        get: () => Promise.resolve(mockTrackingDoc),
        update: jest.fn()
      };

      mockDb.collection.mockReturnValue({
        doc: () => mockTrackingRef
      } as any);

      // Act
      const response = await GET(request);

      // Assert
      expect(response.status).toBe(307); // Redirect
      expect(String(response.headers.get('location'))).toContain('home');
      expect(mockTrackingRef.update).not.toHaveBeenCalled();
    });

    it('should handle database errors gracefully', async () => {
      // Arrange
      const request = mockRequest({ id: 'notification123', uid: 'user123' });

      const mockTrackingRef = {
        get: () => Promise.reject(new Error('Database error')),
        update: jest.fn()
      };

      mockDb.collection.mockReturnValue({
        doc: () => mockTrackingRef
      } as any);

      // Act
      const response = await GET(request);

      // Assert
      expect(response.status).toBe(307); // Still redirect
      expect(String(response.headers.get('location'))).toContain('home');
    });
  });
}); 