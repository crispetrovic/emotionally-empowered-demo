export const mockAuth = {
  verifySessionCookie: jest.fn().mockResolvedValue({ uid: 'mock-uid' }),
  createSessionCookie: jest.fn().mockResolvedValue('mock-session-cookie'),
};

export const mockDb = {
  collection: jest.fn(() => ({
    doc: jest.fn(() => ({
      get: jest.fn().mockResolvedValue({
        exists: true,
        data: jest.fn(() => ({})),
        id: 'mock-id',
      }),
      set: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
    })),
  })),
  doc: jest.fn(() => ({
    get: jest.fn().mockResolvedValue({
      exists: true,
      data: jest.fn(() => ({})),
      id: 'mock-id',
    }),
    set: jest.fn().mockResolvedValue({}),
    update: jest.fn().mockResolvedValue({}),
  })),
}; 