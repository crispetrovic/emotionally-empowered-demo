import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import MakeEntryPage from '@/app/make-entry/page';
import { AuthProvider } from '@/context/AuthContext';
import { EntriesProvider } from '@/context/EntriesContext';
import { useRouter } from 'next/navigation';
import '@testing-library/jest-dom';

// Mock Next Router
const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  refresh: jest.fn(),
} as const;

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => mockRouter),
  usePathname: jest.fn().mockReturnValue('/make-entry')
}));

// Mock Auth Context
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn().mockReturnValue({
    user: { uid: 'test-user-id' },
    loading: false
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Mock Entries Context
jest.mock('@/context/EntriesContext', () => ({
  useEntries: jest.fn().mockReturnValue({
    entries: [],
    loading: false,
    error: null,
    addEntry: jest.fn().mockResolvedValue({
      id: 'test-entry-id',
      userId: 'test-user-id',
      emotion: 'happy',
      summary: 'Test summary',
      description: 'Test description',
      location: 'home',
      action: 'log',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }),
    refreshEntries: jest.fn()
  }),
  EntriesProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Mock Emotions Context
jest.mock('@/context/EmotionsContext', () => ({
  useEmotions: jest.fn().mockReturnValue({
    emotions: [
      { id: 'happy', name: 'HAPPY', displayName: 'Happy', color: '#FFD700' },
      { id: 'sad', name: 'SAD', displayName: 'Sad', color: '#6B7280' }
    ],
    loading: false
  })
}));

// Mock dynamic imports
jest.mock('next/dynamic', () => () => {
  return function DynamicComponent(props: any) {
    return (
      <div data-testid="action-grid">
        <button
          data-testid="complete-log"
          onClick={() => props.onComplete({
            emotion: 'happy',
            summary: 'Test summary',
            description: 'Test description',
            location: 'home',
            action: 'log'
          })}
        >
          Complete Log
        </button>
      </div>
    );
  };
});

// Mock EntryWrapper component (which now uses dynamic imports)
jest.mock('@/components/entry/EntryWrapper', () => ({
  __esModule: true,
  default: ({ onComplete }: { onComplete: (data: any) => void }) => (
    <div data-testid="action-grid">
      <button
        data-testid="complete-log"
        onClick={() => onComplete({
          emotion: 'happy',
          summary: 'Test summary',
          description: 'Test description',
          location: 'home',
          action: 'log'
        })}
      >
        Complete Log
      </button>
    </div>
  )
}));

// Mock ConversationalEntry component
jest.mock('@/components/entry/ConversationalEntry', () => ({
  __esModule: true,
  default: ({ onComplete }: { onComplete: (data: any) => void }) => (
    <div data-testid="action-grid">
      <button
        data-testid="complete-log"
        onClick={() => onComplete({
          emotion: 'happy',
          summary: 'Test summary',
          description: 'Test description',
          location: 'home',
          action: 'log'
        })}
      >
        Complete Log
      </button>
    </div>
  )
}));

// Mock performance tracking
jest.mock('@/utils/performance', () => ({
  trackPerformance: jest.fn().mockReturnValue({
    mark: jest.fn(),
    end: jest.fn()
  })
}));

describe('Entry Creation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should create a basic log entry', async () => {
    render(
      <AuthProvider>
        <EntriesProvider>
          <MakeEntryPage />
        </EntriesProvider>
      </AuthProvider>
    );

    // Wait for the component to render
    await waitFor(() => {
      expect(screen.getByTestId('action-grid')).toBeInTheDocument();
    });

    // Click the complete log button
    const completeLogButton = screen.getByTestId('complete-log');
    fireEvent.click(completeLogButton);

    // Verify entry was added and navigation occurred
    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/home');
    });
  });
});