// [2025-06-22] Firebase messaging mock to fix test failures
export const getMessaging = jest.fn(() => ({}));
export const isSupported = jest.fn(() => Promise.resolve(true));
export const getToken = jest.fn(() => Promise.resolve('mock-fcm-token'));
export const onMessage = jest.fn(() => jest.fn()); // Returns unsubscribe function
export const onBackgroundMessage = jest.fn(() => jest.fn()); // Returns unsubscribe function 