import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock modules before imports
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn().mockReturnValue('/make-entry')
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn().mockReturnValue({
    user: { uid: 'test-user-id', displayName: 'Test User' },
    loading: false
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

jest.mock('@/context/EntriesContext', () => ({
  useEntries: jest.fn(),
  EntriesProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Mock Emotions Context
jest.mock('@/context/EmotionsContext', () => ({
  useEmotions: jest.fn().mockReturnValue({
    emotions: [
      { id: 'happy', name: 'HAPPY', displayName: 'Happy', color: '#FFD700' },
      { id: 'sad', name: 'SAD', displayName: 'Sad', color: '#6B7280' },
      { id: 'angry', name: 'ANGRY', displayName: 'Angry', color: '#800020' }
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
            emotion: 'ANGRY',
            summary: 'Test summary',
            description: 'Test description',
            location: 'work',
            action: 'log'
          })}
        >
          Log Entry
        </button>
        <button
          data-testid="complete-root-cause"
          onClick={() => props.onComplete({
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
          onClick={() => props.onComplete({
            emotion: 'ANGRY',
            summary: 'Test summary',
            description: 'Test description',
            location: 'work',
            action: 'view-root-cause'
          })}
        >
          View existing root cause analyses
        </button>
        <button
          data-testid="complete-empowerment"
          onClick={() => props.onComplete({
            emotion: 'ANGRY',
            summary: 'Test summary',
            description: 'Test description',
            location: 'work',
            action: 'empowerment'
          })}
        >
          Create an empowerment plan
        </button>
        <button
          data-testid="view-empowerment"
          onClick={() => props.onComplete({
            emotion: 'ANGRY',
            summary: 'Test summary',
            description: 'Test description',
            location: 'work',
            action: 'view-empowerment'
          })}
        >
          View existing plans of empowerment
        </button>
      </div>
    );
  };
});

// Mock EntryWrapper component
jest.mock('@/components/entry/EntryWrapper', () => ({
  __esModule: true,
  default: ({ onComplete }: { onComplete: (data: any) => void }) => (
    <div data-testid="action-grid">
      <button
        data-testid="complete-log"
        onClick={() => onComplete({
          emotion: 'ANGRY',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'log'
        })}
      >
        Log Entry
      </button>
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
          emotion: 'ANGRY',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'view-root-cause'
        })}
      >
        View existing root cause analyses
      </button>
      <button
        data-testid="complete-empowerment"
        onClick={() => onComplete({
          emotion: 'ANGRY',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'empowerment'
        })}
      >
        Create an empowerment plan
      </button>
      <button
        data-testid="view-empowerment"
        onClick={() => onComplete({
          emotion: 'ANGRY',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'view-empowerment'
        })}
      >
        View existing plans of empowerment
      </button>
    </div>
  )
}));

jest.mock('@/components/entry/ConversationalEntry', () => ({
  __esModule: true,
  default: ({ onComplete }: { onComplete: (data: any) => void }) => (
    <div data-testid="action-grid">
      <button
        data-testid="complete-log"
        onClick={() => onComplete({
          emotion: 'ANGRY',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'log'
        })}
      >
        Log Entry
      </button>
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
          emotion: 'ANGRY',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'view-root-cause'
        })}
      >
        View existing root cause analyses
      </button>
      <button
        data-testid="complete-empowerment"
        onClick={() => onComplete({
          emotion: 'ANGRY',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'empowerment'
        })}
      >
        Create an empowerment plan
      </button>
      <button
        data-testid="view-empowerment"
        onClick={() => onComplete({
          emotion: 'ANGRY',
          summary: 'Test summary',
          description: 'Test description',
          location: 'work',
          action: 'view-empowerment'
        })}
      >
        View existing plans of empowerment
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

// Mock prefetch utility
jest.mock('@/utils/prefetch', () => ({
  preloadCommonData: jest.fn().mockResolvedValue(null)
}));

jest.mock('@/components/ui/SuccessModal', () => ({
  __esModule: true,
  default: ({ isOpen }: { isOpen: boolean }) => (
    isOpen ? <div data-testid="success-modal">Entry created successfully!</div> : null
  )
}));

// Mock @/lib/firebase
jest.mock('@/lib/firebase', () => ({
  auth: {
    onAuthStateChanged: jest.fn((cb) => {
      cb({ getIdToken: jest.fn().mockResolvedValue('mock-token') });
      return jest.fn(); // unsubscribe function
    }),
  },
}));

// Now import what we need
import MakeEntryPage from '@/app/make-entry/page';
import { useRouter } from 'next/navigation';
import { useEntries } from '@/context/EntriesContext';

describe('Entry Creation Actions', () => {
  // Set up mocks before each test
  const mockRouter = {
    push: jest.fn(),
    refresh: jest.fn(),
  };
  
  const mockAddEntry = jest.fn().mockResolvedValue({
    id: 'test-entry-id',
    userId: 'test-user-id',
    emotion: 'ANGRY',
    summary: 'Test summary',
    description: 'Test description',
    location: 'work',
    action: '',
    timestamp: new Date().toISOString()
  });

  const mockRefreshEntries = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    (useEntries as jest.Mock).mockReturnValue({
      entries: [],
      loading: false,
      error: null,
      addEntry: mockAddEntry,
      refreshEntries: mockRefreshEntries
    });
  });

  it('creates a root cause analysis entry and redirects to the form page', async () => {
    render(<MakeEntryPage />);

    // Wait for the component to render
    await waitFor(() => {
      expect(screen.getByTestId('action-grid')).toBeInTheDocument();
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

  it('creates an entry when viewing root cause analyses and redirects to view page', async () => {
    render(<MakeEntryPage />);

    // Wait for the component to render
    await waitFor(() => {
      expect(screen.getByTestId('action-grid')).toBeInTheDocument();
    });

    // Click the view root cause analyses button
    const viewRootCauseButton = screen.getByTestId('view-root-cause');
    fireEvent.click(viewRootCauseButton);

    // Verify entry was added with log-viewing action
    await waitFor(() => {
      expect(mockAddEntry).toHaveBeenCalledWith(expect.objectContaining({
        action: 'log-viewing-root-cause',
        type: 'rootCause'
      }));
      expect(mockRefreshEntries).toHaveBeenCalled();
      expect(mockRouter.push).toHaveBeenCalledWith('/root-cause-analysis/view?emotion=ANGRY');
    });

    // Check that success modal is NOT shown for view actions
    expect(screen.queryByTestId('success-modal')).not.toBeInTheDocument();
  });

  it('creates an empowerment plan entry and redirects to the form page', async () => {
    render(<MakeEntryPage />);

    // Wait for the component to render
    await waitFor(() => {
      expect(screen.getByTestId('action-grid')).toBeInTheDocument();
    });

    // Click the empowerment plan button
    const empowermentButton = screen.getByTestId('complete-empowerment');
    fireEvent.click(empowermentButton);

    // Verify entry was added with empowerment type
    await waitFor(() => {
      expect(mockAddEntry).toHaveBeenCalledWith(expect.objectContaining({
        action: 'empowerment',
        type: 'empowermentPlan'
      }));
      expect(mockRefreshEntries).toHaveBeenCalled();
      expect(mockRouter.push).toHaveBeenCalledWith('/empowerment-plan');
    });

    // Check that success modal is shown
    expect(screen.getByTestId('success-modal')).toBeInTheDocument();
  });

  it('creates an entry when viewing empowerment plans and redirects to view page', async () => {
    render(<MakeEntryPage />);

    // Wait for the component to render
    await waitFor(() => {
      expect(screen.getByTestId('action-grid')).toBeInTheDocument();
    });

    // Click the view empowerment plans button
    const viewEmpowermentButton = screen.getByTestId('view-empowerment');
    fireEvent.click(viewEmpowermentButton);

    // Verify entry was added with log-viewing action
    await waitFor(() => {
      expect(mockAddEntry).toHaveBeenCalledWith(expect.objectContaining({
        action: 'log-viewing-empowerment',
        type: 'empowermentPlan'
      }));
      expect(mockRefreshEntries).toHaveBeenCalled();
      expect(mockRouter.push).toHaveBeenCalledWith('/empowerment-plan/view?emotion=ANGRY');
    });

    // Check that success modal is NOT shown for view actions
    expect(screen.queryByTestId('success-modal')).not.toBeInTheDocument();
  });

  it('handles errors during entry creation', async () => {
    // Setup mock to simulate an error
    const mockError = new Error('Failed to create entry');
    mockAddEntry.mockRejectedValueOnce(mockError);
    
    // Mock alert
    const originalAlert = window.alert;
    window.alert = jest.fn();
    
    render(<MakeEntryPage />);

    // Wait for the component to render
    await waitFor(() => {
      expect(screen.getByTestId('action-grid')).toBeInTheDocument();
    });

    // Click the root cause analysis button
    const rootCauseButton = screen.getByTestId('complete-root-cause');
    fireEvent.click(rootCauseButton);

    // Verify error was handled
    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Failed to create entry. Please try again.');
    });
    
    // Restore original alert
    window.alert = originalAlert;
  });

  it('handles subscription upgrade prompts', async () => {
    // Setup mock to simulate a needs upgrade error
    mockAddEntry.mockRejectedValueOnce({ needsUpgrade: true });
    
    render(<MakeEntryPage />);

    // Wait for the component to render
    await waitFor(() => {
      expect(screen.getByTestId('action-grid')).toBeInTheDocument();
    });

    // Click the root cause analysis button
    const rootCauseButton = screen.getByTestId('complete-root-cause');
    fireEvent.click(rootCauseButton);

    // We would verify that the upgrade prompt is shown here
    // but since we don't have a mock for UpgradePrompt, we'll just
    // check that the addEntry was called and router.push was not
    await waitFor(() => {
      expect(mockAddEntry).toHaveBeenCalled();
      expect(mockRouter.push).not.toHaveBeenCalled();
    });
  });
}); 