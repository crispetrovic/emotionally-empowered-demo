// Mock version of firebase/app
export const initializeApp = jest.fn(() => ({
  auth: jest.fn(),
  firestore: jest.fn(),
  storage: jest.fn(),
}));

export const getApp = jest.fn(() => ({
  auth: jest.fn(),
  firestore: jest.fn(),
  storage: jest.fn(),
}));

export const getApps = jest.fn(() => []); 