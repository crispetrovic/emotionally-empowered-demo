const nextJest = require('next/jest');

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: './',
});

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // [2025-06-22] Mock Firebase modules to fix test failures
    '^firebase/auth$': '<rootDir>/src/__mocks__/firebase/auth.ts',
    '^firebase/firestore$': '<rootDir>/src/__mocks__/firebase/firestore.ts',
    '^firebase/app$': '<rootDir>/src/__mocks__/firebase/app.ts',
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(uuid|gaxios|gcp-metadata|google-auth-library|firebase-admin)/.*)',
  ],
  testMatch: [
    // 2024-06-09: Ensure all __tests__ directories next to code are picked up
    '**/__tests__/**/*.test.[jt]s?(x)',
    '**/__tests__/(home|history|entry|chart|signup|auth|subscription*|lessons|lesson*-completion).test.[jt]s?(x)',
    '**/__tests__/api/*.test.[jt]s?(x)',
    '**/__tests__/lib/*.test.[jt]s?(x)',
    '**/__tests__/components/*.test.[jt]s?(x)',
    '**/__tests__/components/ui/*.test.[jt]s?(x)',
    '**/__tests__/components/*/*.test.[jt]s?(x)',
    '**/__tests__/context/*.test.[jt]s?(x)',
    '**/__tests__/pages/*.test.[jt]s?(x)',
    '**/__tests__/middleware.test.[jt]s?(x)',
    'src/app/**/__tests__/**/*.test.[jt]s?(x)',
    '**/__tests__/app/**/*.test.[jt]s?(x)'
  ],
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/pages/_app.tsx',
    '!src/pages/_document.tsx',
  ],
  verbose: true,
  // Increase default timeout for all tests
  testTimeout: 10000,
  // Configure how tests are retried
  maxWorkers: '50%',
  // Add settings for handling async operations
  testEnvironmentOptions: {
    url: 'http://localhost:3000'
  },
  // Add globals for Jest
  globals: {
    'ts-jest': {
      tsconfig: '<rootDir>/tsconfig.json',
    },
  },
  // Ensure proper test environment setup
  injectGlobals: true,
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = createJestConfig(customJestConfig); 