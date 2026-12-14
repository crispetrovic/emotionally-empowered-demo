// Mock setup
jest.mock('firebase/auth', () => {
  return {
    getAuth: jest.fn(() => ({})),
    onAuthStateChanged: jest.fn((auth, cb) => {
      // Call the callback with null after a brief delay to simulate authentication state change
      setTimeout(() => cb(null), 100);
      // Return mock unsubscribe function
      return jest.fn();
    }),
    signInWithPopup: jest.fn(),
    signInWithRedirect: jest.fn(),
    GoogleAuthProvider: jest.fn(),
    signOut: jest.fn(() => Promise.resolve()),
    getRedirectResult: jest.fn(() => Promise.resolve(null))
  };
});

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  refresh: jest.fn()
};

// Update the router mock to use a factory function
jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter
}));

// Mock API client
jest.mock('@/lib/api/apiClient', () => ({
  apiRequest: jest.fn(() => Promise.resolve({}))
}));

jest.mock('@/lib/auth/crossTabAuth', () => ({
  getCrossTabAuthManager: () => ({
    signOut: jest.fn()
  })
}));

// Mock firebase.ts to avoid initialization errors
jest.mock('@/lib/firebase', () => ({
  auth: {},
  db: null
}));

import { useAuth } from '@/context/AuthContext';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AuthProvider } from '@/context/AuthContext';

const TestComponent = () => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div data-testid="loading">Loading...</div>;
  }
  
  if (!user) {
    return <div data-testid="no-user">Not signed in</div>;
  }
  
  return (
    <div data-testid="user-content">
      User is signed in
    </div>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.replace.mockReset();
    mockRouter.push.mockReset();
    mockRouter.refresh.mockReset();
    
    // Increase the timeout for waitFor to handle the auth state transition
    jest.setTimeout(5000);
  });

  it('should show no-user state when auth is not initialized', async () => {
    // Render the component, which shows no-user state
    render(<AuthProvider><TestComponent /></AuthProvider>);
    
    // Check that the non-authenticated state is shown
    expect(screen.getByTestId('no-user')).toBeInTheDocument();
  });
}); 