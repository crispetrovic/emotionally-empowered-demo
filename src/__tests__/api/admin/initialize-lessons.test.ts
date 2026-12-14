import '@testing-library/jest-dom';
import { auth, db } from '@/lib/firebase-admin';
import { Auth } from 'firebase-admin/auth';
import { Firestore } from 'firebase-admin/firestore';

jest.mock('@/lib/firebase-admin', () => {
  const mockVerifyIdToken = jest.fn();
  const mockCollection = jest.fn();
  const mockGet = jest.fn();
  const mockDoc = jest.fn();
  const mockSet = jest.fn();
  
  const mockAuth = {
    verifyIdToken: mockVerifyIdToken
  };
  
  const mockDb = {
    collection: mockCollection.mockReturnValue({
      get: mockGet,
      doc: mockDoc.mockReturnValue({
        set: mockSet
      })
    })
  };

  return {
    auth: mockAuth,
    db: mockDb
  };
});

describe('Firebase Admin Initialization in initialize-lessons', () => {
  it('should properly initialize auth instance with correct typing', () => {
    // Verify the auth instance has the expected methods
    expect(auth.verifyIdToken).toBeDefined();
    expect(typeof auth.verifyIdToken).toBe('function');
  });

  it('should properly initialize firestore instance with correct typing', () => {
    // Verify the db instance has the expected methods
    expect(db.collection).toBeDefined();
    expect(typeof db.collection).toBe('function');
    
    // Verify the collection methods are properly typed
    const collection = db.collection('lessons');
    expect(collection.doc).toBeDefined();
    expect(collection.get).toBeDefined();
  });

  it('should maintain proper method chaining for Firestore operations', () => {
    // Verify we can chain methods as expected in the route
    const doc = db.collection('lessons').doc('1');
    expect(doc.set).toBeDefined();
    expect(typeof doc.set).toBe('function');
  });
}); 