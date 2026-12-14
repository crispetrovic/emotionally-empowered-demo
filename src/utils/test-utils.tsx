import React from 'react';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { EntriesProvider } from '@/context/EntriesContext';
import { EmotionsProvider } from '@/context/EmotionsContext';
import { LoadingProvider } from '@/context/LoadingContext';
import { OnboardingProvider } from '@/context/OnboardingContext';

// Create a mock theme context
const mockTheme = {
  theme: 'light',
  setTheme: jest.fn(),
  systemTheme: 'light',
  themes: ['light', 'dark'],
  mounted: true
};

// Mock the ThemeContext
jest.mock('@/context/ThemeContext', () => ({
  ...jest.requireActual('@/context/ThemeContext'),
  useTheme: () => mockTheme
}));

// Mock Firebase
jest.mock('@/lib/firebase', () => {
  const mockAuth = {
    onAuthStateChanged: jest.fn(),
    signOut: jest.fn(),
    currentUser: null
  };

  return {
    initializeFirebase: jest.fn().mockReturnValue({
      app: {},
      auth: mockAuth,
      db: {}
    })
  };
});

export function renderWithProviders(ui: React.ReactElement) {
  return render(
    <ThemeProvider>
      <LoadingProvider>
        <AuthProvider>
          <EmotionsProvider>
            <EntriesProvider>
              <OnboardingProvider>
                {ui}
              </OnboardingProvider>
            </EntriesProvider>
          </EmotionsProvider>
        </AuthProvider>
      </LoadingProvider>
    </ThemeProvider>
  );
} 