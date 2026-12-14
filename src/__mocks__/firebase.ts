import { Firestore } from 'firebase/firestore';
import { Auth } from 'firebase/auth';
import { FirebaseApp } from 'firebase/app';

const mockAuth = {
  currentUser: { uid: 'test-user-id' },
  onAuthStateChanged: jest.fn(() => jest.fn()), // Return a cleanup function
  signOut: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signInWithRedirect: jest.fn(),
  getAuth: jest.fn(),
  GoogleAuthProvider: jest.fn(),
} as unknown as Auth;

const mockDb = {
  collection: jest.fn(() => ({
    doc: jest.fn(() => ({
      collection: jest.fn(() => ({
        orderBy: jest.fn(() => ({
          get: jest.fn(() => Promise.resolve({
            docs: [],
            forEach: jest.fn(),
          })),
          onSnapshot: jest.fn((callback) => {
            callback({
              docs: [],
              forEach: jest.fn(),
            });
            return jest.fn();
          }),
        })),
        add: jest.fn(() => Promise.resolve({ id: 'mock-id' })),
        get: jest.fn(() => Promise.resolve({
          docs: [],
          forEach: jest.fn(),
        })),
        onSnapshot: jest.fn((callback) => {
          callback({
            docs: [],
            forEach: jest.fn(),
          });
          return jest.fn();
        }),
      })),
      set: jest.fn(() => Promise.resolve()),
      update: jest.fn(() => Promise.resolve()),
      get: jest.fn(() => Promise.resolve({
        exists: true,
        data: jest.fn(() => ({})),
        id: 'mock-id',
      })),
      onSnapshot: jest.fn((callback) => {
        callback({
          exists: true,
          data: jest.fn(() => ({})),
          id: 'mock-id',
        });
        return jest.fn();
      }),
    })),
    where: jest.fn(() => ({
      orderBy: jest.fn(() => ({
        get: jest.fn(() => Promise.resolve({
          docs: [
            {
              id: 'test-doc-1',
              data: () => ({
                goal: 'Test Goal 1',
                actionSteps: 'Test Action Steps 1',
                emotion: 'joy',
                createdAt: new Date(),
              }),
            },
          ],
        })),
      })),
    })),
  })),
  doc: jest.fn(() => ({
    get: jest.fn(() => Promise.resolve({
      exists: true,
      data: jest.fn(() => ({})),
      id: 'mock-id',
    })),
    set: jest.fn(() => Promise.resolve()),
    update: jest.fn(() => Promise.resolve()),
    onSnapshot: jest.fn((callback) => {
      callback({
        exists: true,
        data: jest.fn(() => ({})),
        id: 'mock-id',
      });
      return jest.fn();
    }),
  })),
} as unknown as Firestore;

const mockApp = {} as FirebaseApp;

const mockStorage = {
  ref: jest.fn(() => ({
    put: jest.fn(() => Promise.resolve({
      ref: {
        getDownloadURL: jest.fn(() => Promise.resolve('https://example.com/image.jpg')),
      },
    })),
    getDownloadURL: jest.fn(() => Promise.resolve('https://example.com/image.jpg')),
  })),
};

export { mockAuth as auth, mockDb as db, mockApp as app, mockStorage as storage }; 