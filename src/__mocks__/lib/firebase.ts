import { jest } from '@jest/globals';

export const firebaseConfig = {
  apiKey: 'mock-api-key',
  authDomain: 'mock-auth-domain',
  projectId: 'mock-project-id',
  storageBucket: 'mock-storage-bucket',
  messagingSenderId: 'mock-messaging-sender-id',
  appId: 'mock-app-id'
};

export const app = {
  auth: jest.fn(),
  firestore: jest.fn(),
  storage: jest.fn(),
};

export const auth = {
  currentUser: null,
  signInWithRedirect: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: jest.fn(),
};

export const db = {
  collection: jest.fn(() => ({
    doc: jest.fn(() => ({
      collection: jest.fn(() => ({
        add: jest.fn(() => Promise.resolve({ id: 'mock-id' })),
        get: jest.fn(() => Promise.resolve({
          docs: [],
          forEach: jest.fn(),
        })),
      })),
      set: jest.fn(() => Promise.resolve()),
      update: jest.fn(() => Promise.resolve()),
      get: jest.fn(() => Promise.resolve({
        exists: true,
        data: jest.fn(() => ({})),
        id: 'mock-id',
      })),
    })),
  })),
};

export const storage = {
  ref: jest.fn(() => ({
    put: jest.fn(() => Promise.resolve({
      ref: {
        getDownloadURL: jest.fn(() => Promise.resolve('https://example.com/image.jpg')),
      },
    })),
    getDownloadURL: jest.fn(() => Promise.resolve('https://example.com/image.jpg')),
  })),
}; 