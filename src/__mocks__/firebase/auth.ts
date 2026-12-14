export const getAuth = jest.fn(() => ({
  currentUser: null,
  signInWithPopup: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: jest.fn(),
}));

export const GoogleAuthProvider = jest.fn();
export const signInWithPopup = jest.fn();
export const signOut = jest.fn();
export const onAuthStateChanged = jest.fn();
export const signInWithRedirect = jest.fn();

// [2025-06-22] Added missing Firebase auth functions to fix test failures
export const setPersistence = jest.fn(() => Promise.resolve());
export const browserSessionPersistence = 'browserSessionPersistence'; 