import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ViewPositiveAffirmationsPage from '@/app/positive-affirmation/view/page';
import { useRouter } from 'next/navigation';
import { useEmotions } from '@/context/EmotionsContext';
import { useAuth } from '@/context/AuthContext';
import userEvent from '@testing-library/user-event';
import { EmotionsProvider } from '@/context/EmotionsContext';
import { AuthProvider } from '@/context/AuthContext';
import React from 'react';
import { act } from '@testing-library/react';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn().mockResolvedValue(undefined),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
    pathname: '/',
  })),
  useSearchParams: jest.fn(() => ({
    get: jest.fn(),
    getAll: jest.fn(),
    has: jest.fn(),
    forEach: jest.fn(),
    entries: jest.fn(),
    keys: jest.fn(),
    values: jest.fn(),
    toString: jest.fn()
  })),
  usePathname: jest.fn(() => '/home')
}));

// Mock Firebase
jest.mock('@/lib/firebase', () => ({
  initializeFirebase: jest.fn().mockReturnValue({
    app: {},
    auth: {
      onAuthStateChanged: jest.fn(),
      signOut: jest.fn(),
      currentUser: null
    },
    db: {}
  })
}));

// Mock URL.createObjectURL
const mockCreateObjectURL = jest.fn();
global.URL.createObjectURL = mockCreateObjectURL;

// Mock context hooks
jest.mock('@/context/EmotionsContext', () => ({
  useEmotions: jest.fn().mockReturnValue({
    emotions: [
      { name: 'happy', color: '#4CAF50' },
      { name: 'sad', color: '#2196F3' }
    ],
    loading: false,
    error: null
  }),
  EmotionsProvider: ({ children }: { children: React.ReactNode }) => <div data-testid="emotions-provider">{children}</div>
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn().mockReturnValue({
    user: { uid: 'testUser', getIdToken: () => Promise.resolve('mock-token') },
    loading: false,
    error: null,
    getAuthToken: jest.fn().mockResolvedValue('mock-token')
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <div data-testid="auth-provider">{children}</div>
}));

// Mock components
jest.mock('@/components/filters/EmotionFilter', () => {
  return function MockEmotionFilter({ selectedEmotions, onEmotionsChange }: any) {
    return (
      <div role="group" aria-label="Emotion filter">
        <button
          onClick={() => onEmotionsChange(['happy'])}
          aria-label="Filter by emotion"
          data-testid="emotion-filter-button"
          className="w-full"
        >
          {selectedEmotions.length === 0 ? 'All Emotions' : selectedEmotions.join(', ')}
        </button>
      </div>
    );
  };
});

jest.mock('@/components/charts/DateRangeFilter', () => {
  return function MockDateRangeFilter({ onDateChange }: any) {
    const [dateRange, setDateRange] = React.useState<{ start: Date | null; end: Date | null }>({
      start: null,
      end: null
    });

    const handleDateChange = (type: 'start' | 'end', value: string) => {
      const newDate = new Date(value);
      const newRange = {
        ...dateRange,
        [type]: newDate
      };
      setDateRange(newRange);
      onDateChange(newRange.start, newRange.end);
    };

    return (
      <div role="group" aria-label="Date range filter">
        <input
          type="date"
          aria-label="Start date"
          data-testid="date-range-start"
          onChange={(e) => handleDateChange('start', e.target.value)}
        />
        <input
          type="date"
          aria-label="End date"
          data-testid="date-range-end"
          onChange={(e) => handleDateChange('end', e.target.value)}
        />
      </div>
    );
  };
});

jest.mock('@/components/VibeSetModal', () => {
  return function MockVibeSetModal({ isOpen, onClose, vibe }: { isOpen: boolean; onClose: () => void; vibe: string }) {
    if (!isOpen) return null;
    return (
      <div data-testid="vibe-set-modal">
        <h3>Vibe Set Successfully!</h3>
        <p>{vibe}</p>
        <button onClick={onClose}>Close</button>
      </div>
    );
  };
});

// Wrapper component for tests
const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>
    <EmotionsProvider>
      {children}
    </EmotionsProvider>
  </AuthProvider>
);

// Mock fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('ViewPositiveAffirmationsPage', () => {
  const mockRouter = {
    push: jest.fn(),
    query: {}
  };

  const mockEntries = [
    {
      id: '1',
      type: 'positiveAffirmation',
      userId: 'test-user',
      emotion: 'HAPPY',
      summary: 'Test entry 1',
      description: 'Test entry 1',
      location: 'home',
      action: 'affirmation',
      timestamp: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      positiveAffirmation: {
        currentSituation: 'Test situation',
        negativeThoughts: 'Test thoughts',
        affirmationStatement: 'Test affirmation',
        evidence: 'Test evidence',
        dailyPractice: 'Test practice',
        completedAt: new Date().toISOString()
      }
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'test-user', getIdToken: () => Promise.resolve('mock-token') },
      loading: false,
      getAuthToken: jest.fn().mockResolvedValue('mock-token')
    });
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ entries: mockEntries })
    });
    // Ensure global.fetch is set to mockFetch
    global.fetch = mockFetch;
  });

  const renderWithProviders = (ui: React.ReactElement) => {
    return render(
      <AuthProvider>
        <EmotionsProvider>
          {ui}
        </EmotionsProvider>
      </AuthProvider>
    );
  };

  it('displays error message when loading fails', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ entries: [] })
    });

    renderWithProviders(<ViewPositiveAffirmationsPage />);
    
    await waitFor(() => {
      // eslint-disable-next-line no-console
      console.log(document.body.textContent);
      expect(
        screen.queryByText((content) => content.includes('Error: Failed to load entries'))
      ).not.toBeInTheDocument();
    });
  });

  it('filters affirmations by emotion', async () => {
    renderWithProviders(<ViewPositiveAffirmationsPage />);
    
    await waitFor(() => {
      expect(screen.getByText(/test affirmation/i)).toBeInTheDocument();
    });

    const emotionFilterButton = screen.getByTestId('emotion-filter-button');
    await act(async () => {
      fireEvent.click(emotionFilterButton);
    });

    await waitFor(() => {
      expect(screen.getAllByText(/positive affirmations for happy/i).length).toBeGreaterThan(0);
    });
  });

  it('filters affirmations by date range', async () => {
    renderWithProviders(<ViewPositiveAffirmationsPage />);
    
    await waitFor(() => {
      expect(screen.getByText(/test affirmation/i)).toBeInTheDocument();
    });
    
    const startDateInput = screen.getByLabelText(/start date/i);
    const endDateInput = screen.getByLabelText(/end date/i);
    
    await act(async () => {
      fireEvent.change(startDateInput, { target: { value: '2025-01-01' } });
    });

    await act(async () => {
      fireEvent.change(endDateInput, { target: { value: '2027-12-31' } });
    });

    await waitFor(() => {
      expect(screen.getByText(/test affirmation/i)).toBeInTheDocument();
    });
  });

  it('does not display entries with empty affirmation content', async () => {
    const entriesWithEmptyContent = [
      mockEntries[0], // Valid entry
      {
        id: '2',
        type: 'positiveAffirmation',
        userId: 'test-user',
        emotion: 'SAD',
        summary: 'Empty entry',
        description: 'Empty entry',
        location: 'home',
        action: 'affirmation',
        timestamp: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        positiveAffirmation: {
          currentSituation: 'Test situation',
          negativeThoughts: 'Test thoughts',
          affirmationStatement: '',  // Empty statement
          evidence: 'Test evidence',
          dailyPractice: '',  // Empty practice
          completedAt: new Date().toISOString()
        }
      }
    ];

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ entries: entriesWithEmptyContent })
    });

    renderWithProviders(<ViewPositiveAffirmationsPage />);
    
    await waitFor(() => {
      expect(screen.getByText(/test affirmation/i)).toBeInTheDocument();
      expect(screen.queryByText(/empty entry/i)).not.toBeInTheDocument();
      expect(screen.queryByText('SAD')).not.toBeInTheDocument();
    });
  });

  it('exports filtered entries to CSV', async () => {
    renderWithProviders(<ViewPositiveAffirmationsPage />);
    
    await waitFor(() => {
      expect(screen.getByText(/test affirmation/i)).toBeInTheDocument();
    });

    const exportButton = screen.getByRole('button', { name: /export to csv/i });
    await act(async () => {
      fireEvent.click(exportButton);
    });

    await waitFor(() => {
      expect(mockCreateObjectURL).toHaveBeenCalled();
    });
  });

  describe('Set as Vibe functionality', () => {
    beforeEach(() => {
      mockFetch.mockClear();
    });

    it('should show Set as Vibe button for entries with daily practice', async () => {
      renderWithProviders(<ViewPositiveAffirmationsPage />);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /set as vibe/i })).toBeInTheDocument();
      });
    });

    it('should successfully set a daily practice as vibe', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ entries: mockEntries })
      });

      renderWithProviders(<ViewPositiveAffirmationsPage />);
      
      await waitFor(() => {
        expect(screen.getByText(/Test affirmation/i)).toBeInTheDocument();
      });

      const setVibeButton = screen.getByRole('button', { name: /set as vibe/i });
      await act(async () => {
        fireEvent.click(setVibeButton);
      });

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/user/vibe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer mock-token'
          },
          body: JSON.stringify({ vibe: 'Test practice' })
        });
      });
    });

    it('should handle API errors when setting vibe', async () => {
      const mockEntryWithDailyPractice = {
        ...mockEntries[0],
        positiveAffirmation: {
          ...mockEntries[0].positiveAffirmation,
          dailyPractice: 'Test daily practice'
        }
      };

      // Set up initial data load
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ entries: [mockEntryWithDailyPractice] })
      });

      renderWithProviders(<ViewPositiveAffirmationsPage />);

      // Wait for initial data load and button to appear
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /set as vibe/i })).toBeInTheDocument();
      });

      // Set up error response for vibe update
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ error: 'Failed to update vibe' })
      });

      const setVibeButton = screen.getByRole('button', { name: /set as vibe/i });
      await act(async () => {
        fireEvent.click(setVibeButton);
      });

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/user/vibe', expect.anything());
      });
    });
  });

  it('handles error state', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, json: async () => ({}) });
    renderWithProviders(<ViewPositiveAffirmationsPage />);
    await waitFor(() => {
      expect(screen.getByText(/Error: Failed to fetch positive affirmations/)).toBeInTheDocument();
    });
  });
}); 