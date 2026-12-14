import { Auth } from 'firebase-admin/auth';

// Mock the Firebase Admin auth module
jest.mock('firebase-admin/auth', () => ({
  getAuth: jest.fn(() => ({
    verifyIdToken: jest.fn(),
    createCustomToken: jest.fn(),
  })),
}));

// Mock the Firebase Admin Firestore module
jest.mock('firebase-admin/firestore', () => ({
  getFirestore: jest.fn(() => ({
    collection: jest.fn(),
    doc: jest.fn(),
  })),
}));

// Mock the Firebase Admin app module
jest.mock('firebase-admin/app', () => ({
  getApps: jest.fn(() => []),
  initializeApp: jest.fn(),
  getApp: jest.fn(),
  cert: jest.fn(),
}));

// Mock firebase-admin
jest.mock('firebase-admin', () => ({
  apps: [],
  initializeApp: jest.fn(),
  credential: {
    cert: jest.fn(),
  },
  auth: jest.fn(() => ({
    verifyIdToken: jest.fn(),
    verifySessionCookie: jest.fn(),
  })),
  firestore: jest.fn(() => ({
    collection: jest.fn(),
    doc: jest.fn(),
  })),
}));

// Mock console.log and console.error to avoid noise in tests
jest.spyOn(console, 'log').mockImplementation();
jest.spyOn(console, 'error').mockImplementation();
jest.spyOn(console, 'warn').mockImplementation();

describe('firebase-admin', () => {
  beforeEach(() => {
    // Clear module cache to ensure we get a fresh instance
    jest.resetModules();
  });

  describe('auth', () => {
    it('should export an Auth instance directly', async () => {
      // Import the module after mocking
      const firebaseAdmin = await import('@/lib/firebase-admin').then(module => module.default);
      
      // Verify firebaseAdmin.auth is defined
      expect(firebaseAdmin).toBeDefined();
      expect(firebaseAdmin.auth).toBeDefined();
      
      // Verify auth has the expected methods
      expect(firebaseAdmin.auth).toHaveProperty('verifyIdToken');
      expect(typeof firebaseAdmin.auth.verifyIdToken).toBe('function');
    });
  });

  describe('db', () => {
    it('should export a Firestore instance', async () => {
      // Import the module after mocking
      const firebaseAdmin = await import('@/lib/firebase-admin').then(module => module.default);
      
      // Verify firebaseAdmin.db is defined
      expect(firebaseAdmin).toBeDefined();
      expect(firebaseAdmin.db).toBeDefined();
    });
  });

  describe('helper methods', () => {
    it('should provide verifySessionCookie helper method', async () => {
      const firebaseAdmin = await import('@/lib/firebase-admin').then(module => module.default);
      
      expect(firebaseAdmin.verifySessionCookie).toBeDefined();
      expect(typeof firebaseAdmin.verifySessionCookie).toBe('function');
    });

    it('should provide createSessionCookie helper method', async () => {
      const firebaseAdmin = await import('@/lib/firebase-admin').then(module => module.default);
      
      expect(firebaseAdmin.createSessionCookie).toBeDefined();
      expect(typeof firebaseAdmin.createSessionCookie).toBe('function');
    });
  });
}); 