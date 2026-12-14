import { render, waitFor, screen } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import '@testing-library/jest-dom';

// Mock firebase/auth
jest.mock('firebase/auth', () => {
  const authStateListeners = [];
  return {
    getAuth: jest.fn(() => ({})),
    onAuthStateChanged: jest.fn((auth, cb) => {
      // Call the callback with null after a brief delay to simulate authentication state change
      setTimeout(() => cb(null), 100);
      // Return mock unsubscribe function
      return jest.fn();
    }),
    signOut: jest.fn(() => Promise.resolve()),
    getRedirectResult: jest.fn(() => Promise.resolve(null))
  };
});

// Mock next/navigation
const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
};

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
}));

// Mock firebase.ts to avoid initialization errors
jest.mock('@/lib/firebase', () => ({
  auth: {},
  db: null
}));

// Mock API client instead of interceptor
jest.mock('@/lib/api/apiClient', () => ({
  apiRequest: jest.fn(() => Promise.resolve({}))
}));

// Mock crossTabAuth
jest.mock('@/lib/auth/crossTabAuth', () => ({
  getCrossTabAuthManager: () => ({
    signOut: jest.fn()
  })
}));

// Test component that uses auth context
const ProtectedComponent = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div data-testid="loading">Loading...</div>;
  }

  if (!user) {
    return <div data-testid="no-user">Please sign in</div>;
  }

  return <div data-testid="protected">Protected Content</div>;
};

describe('Session Handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.replace.mockReset();
    mockRouter.push.mockReset();
    
    // Increase the timeout for waitFor to handle the auth state transition
    jest.setTimeout(5000);
  });

  it('should show no-user state when auth is not initialized', async () => {
    // Render the component, which shows no-user state
    render(<AuthProvider><ProtectedComponent /></AuthProvider>);
    
    // Check that the non-authenticated state is shown
    expect(screen.getByTestId('no-user')).toBeInTheDocument();
  });
}); 