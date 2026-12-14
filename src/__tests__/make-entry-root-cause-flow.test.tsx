import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import MakeEntryPage from '@/app/make-entry/page';
import RootCauseAnalysisPage from '@/app/root-cause-analysis/page';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useEntries } from '@/context/EntriesContext';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import '@testing-library/jest-dom';

// Mock Next Router
const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  refresh: jest.fn(),
} as const;

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => mockRouter),
  usePathname: jest.fn().mockImplementation(() => {
    const mockRoute = process.env.MOCK_ROUTE;
    if (mockRoute === '/root-cause-analysis') {
      return '/root-cause-analysis';
    }
    return '/make-entry';
  })
}));

// Mock Firebase
jest.mock('firebase/firestore', () => ({
  doc: jest.fn().mockReturnValue('mock-doc-ref'),
  updateDoc: jest.fn().mockResolvedValue(undefined),
  collection: jest.fn().mockReturnValue('mock-collection-ref')
}));

// Mock lib/firebase module
jest.mock('@/lib/firebase', () => ({
  initializeFirebase: jest.fn().mockReturnValue({
    db: {}
  })
}));

// Mock Auth Context
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn().mockReturnValue({
    user: { uid: 'test-user-id', displayName: 'Test User' },
    loading: false
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Mock Theme Context
jest.mock('@/context/ThemeContext', () => ({
  useTheme: jest.fn(() => ({
    theme: 'light',
    setTheme: jest.fn(),
    toggleTheme: jest.fn()
  })),
  ThemeProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Mock Onboarding Context
jest.mock('@/context/OnboardingContext', () => ({
  useOnboarding: jest.fn(() => ({
    currentTourId: null,
    hasCompletedCurrentPageTour: true,
    startOnboarding: jest.fn(),
    endOnboarding: jest.fn(),
    setCurrentStep: jest.fn(),
    currentStep: 0
  })),
  OnboardingProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Mock Entries Context - define functions directly in the mock
jest.mock('@/context/EntriesContext', () => {
  // Define addEntry directly in the mock
  const mockAddEntryFn = jest.fn().mockImplementation((entry) => {
    return Promise.resolve({
      id: 'test-entry-id',
      userId: 'test-user-id',
      ...entry,
      timestamp: new Date().toISOString()
    });
  });

  const mockRefreshEntriesFn = jest.fn();
  
  return {
    useEntries: jest.fn().mockReturnValue({
      entries: [{
        id: 'test-entry-id',
        emotion: 'ANGRY',
        description: 'I got into an argument with a coworker',
        location: 'work',
        timestamp: new Date().toISOString(),
        action: 'root-cause',
        rootCauseAnalysis: {
          situation: 'I got into an argument with a coworker',
          thoughts: '',
          emotions: '',
          behavior: '',
          rootCause: '',
          completedAt: new Date().toISOString()
        }
      }],
      loading: false,
      error: null,
      addEntry: mockAddEntryFn,
      refreshEntries: mockRefreshEntriesFn
    }),
    EntriesProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
  };
});

// Expose mock functions for assertions
const mockAddEntry = (useEntries as jest.Mock)().addEntry;
const mockRefreshEntries = (useEntries as jest.Mock)().refreshEntries;

// Mock EmotionsContext
jest.mock('@/context/EmotionsContext', () => ({
  useEmotions: jest.fn().mockReturnValue({
    emotions: [
      { id: '1', name: 'ANGRY', displayName: 'Angry', color: '#800020' },
      { id: '2', name: 'SAD', displayName: 'Sad', color: '#6B7280' },
      { id: '3', name: 'ANXIOUS', displayName: 'Anxious', color: '#D97706' }
    ],
    loading: false,
    error: null
  }),
  EmotionsProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Mock Layout
jest.mock('@/components/layout/Layout', () => ({
  __esModule: true,
  default: ({ children, title }: { children: React.ReactNode, title: string }) => (
    <div data-testid="layout">
      <h1>{title}</h1>
      {children}
    </div>
  )
}));

// Mock Card
jest.mock('@/components/ui/Card', () => ({
  __esModule: true,
  default: ({ children, className }: { children: React.ReactNode, className?: string }) => (
    <div data-testid="card" className={className || ''}>
      {children}
    </div>
  )
}));

// Mock EntryWrapper component
jest.mock('@/components/entry/EntryWrapper', () => ({
  __esModule: true,
  default: ({ onComplete }: { onComplete: (data: unknown) => void }) => (
    <div data-testid="entry-wrapper">
      <button
        data-testid="complete-root-cause"
        onClick={() => onComplete({
          emotion: 'ANGRY',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'root-cause'
        })}
      >
        Do a root cause analysis
      </button>
      <button
        data-testid="view-root-cause"
        onClick={() => onComplete({
          emotion: 'ANXIOUS',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'view-root-cause'
        })}
      >
        View existing root cause analyses
      </button>
    </div>
  )
}));

// Mock SuccessModal
jest.mock('@/components/ui/SuccessModal', () => ({
  __esModule: true,
  default: ({ isOpen }: { isOpen: boolean }) => (
    isOpen ? <div data-testid="success-modal">Entry created successfully!</div> : null
  )
}));

// Mock LoadingHeart
jest.mock('@/components/ui/LoadingHeart', () => ({
  __esModule: true,
  default: () => <div data-testid="loading-heart">Loading...</div>
}));

// Mock UI Components
jest.mock('@/components/ui/VoiceInput', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}));

// Mock toast notifications
jest.mock('react-hot-toast', () => ({
  success: jest.fn(),
  error: jest.fn()
}));

// Mock SimpleEntry component
jest.mock('@/components/entry/SimpleEntry', () => ({
  __esModule: true,
  default: ({ onComplete }: { onComplete: (data: unknown) => void }) => (
    <div data-testid="simple-entry">Simple Entry Fallback</div>
  )
}));

describe('Root Cause Analysis Flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Make Entry Page', () => {
    beforeEach(() => {
      // Set the pathname for this test group
      process.env.MOCK_ROUTE = '/make-entry';
      
      // Ensure we have access to the mocks
      jest.resetModules();
    });

    it('creates a root cause analysis entry and redirects to the form page', async () => {
      render(<MakeEntryPage />);

      // Wait for the component to render
      await waitFor(() => {
        expect(screen.getByTestId('entry-wrapper')).toBeInTheDocument();
      });

      // Click the root cause analysis button
      const rootCauseButton = screen.getByTestId('complete-root-cause');
      fireEvent.click(rootCauseButton);

      // Verify entry was added with root cause type
      await waitFor(() => {
        expect(mockAddEntry).toHaveBeenCalledWith(expect.objectContaining({
          action: 'root-cause',
          type: 'rootCause',
          rootCauseAnalysis: expect.objectContaining({
            situation: 'Test description',
            thoughts: '',
            emotions: '',
            behavior: '',
            rootCause: '',
            completedAt: expect.any(String)
          })
        }));
        expect(mockRefreshEntries).toHaveBeenCalled();
        expect(mockRouter.push).toHaveBeenCalledWith('/root-cause-analysis');
      });

      // Check that success modal is shown
      expect(screen.getByTestId('success-modal')).toBeInTheDocument();
    });

    it('creates an entry for viewing root cause analyses and redirects to view page with emotion filter', async () => {
      render(<MakeEntryPage />);

      // Wait for the component to render
      await waitFor(() => {
        expect(screen.getByTestId('entry-wrapper')).toBeInTheDocument();
      });

      // Click the view root cause analyses button
      const viewRootCauseButton = screen.getByTestId('view-root-cause');
      fireEvent.click(viewRootCauseButton);

      // Verify entry was added with log-viewing action
      await waitFor(() => {
        expect(mockAddEntry).toHaveBeenCalledWith(expect.objectContaining({
          action: 'log-viewing-root-cause',
          type: 'rootCause',
          emotion: 'ANXIOUS'
        }));
        expect(mockRefreshEntries).toHaveBeenCalled();
        expect(mockRouter.push).toHaveBeenCalledWith('/root-cause-analysis/view?emotion=ANXIOUS');
      });

      // Check that success modal is NOT shown for view actions
      expect(screen.queryByTestId('success-modal')).not.toBeInTheDocument();
    });
  });

  describe('Root Cause Analysis Page', () => {
    beforeEach(() => {
      // Set the pathname for this test group
      process.env.MOCK_ROUTE = '/root-cause-analysis';
    });

    it('renders the root cause analysis form with pre-filled situation', async () => {
      render(<RootCauseAnalysisPage />);
      
      // Check if the situation field is pre-filled with the entry description
      await waitFor(() => {
        const situationField = screen.getByLabelText('Describe the situation *') as HTMLInputElement;
        expect(situationField.value).toBe('I got into an argument with a coworker');
        expect(situationField).toBeDisabled();
      });
    });
  });
}); 