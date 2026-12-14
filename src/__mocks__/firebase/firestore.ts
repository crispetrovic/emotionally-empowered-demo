export const getFirestore = jest.fn(() => ({}));
export const collection = jest.fn(() => ({
  withConverter: jest.fn(() => ({
    doc: jest.fn(),
    add: jest.fn(),
    get: jest.fn(),
    where: jest.fn(),
  })),
  doc: jest.fn(),
  add: jest.fn(),
  get: jest.fn(),
  where: jest.fn(),
}));
export const doc = jest.fn();
export const getDoc = jest.fn();
export const getDocs = jest.fn();
export const setDoc = jest.fn();
export const updateDoc = jest.fn();
export const deleteDoc = jest.fn();
export const onSnapshot = jest.fn();
export const query = jest.fn();
export const where = jest.fn();
export const orderBy = jest.fn();
export const limit = jest.fn();
// [2025-06-22] Fixed enableIndexedDbPersistence to return a Promise to fix test failures
export const enableIndexedDbPersistence = jest.fn(() => Promise.resolve()); 