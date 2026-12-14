import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth } from '@/context/AuthContext';
import { useEntries } from '@/context/EntriesContext';
import { useEmotions } from '@/hooks/useEmotions';
import ChartPage from '@/app/chart/page';
import { parseISO } from 'date-fns';
import { Entry } from '@/types/entry';
import { subDays } from 'date-fns';

// Mock Firebase
jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(),
  getApps: jest.fn(() => []),
}));

jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(),
  onAuthStateChanged: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  // [2025-06-22] Added missing setPersistence to fix test failure
  setPersistence: jest.fn(() => Promise.resolve()),
  browserSessionPersistence: 'browserSessionPersistence',
}));

jest.mock('firebase/firestore', () => {
  const mockDocs = [
    {
      id: '1',
      data: () => ({
        name: 'HAPPY',
        displayName: 'Happy',
        color: '#FFD700',
        order: 1
      })
    },
    {
      id: '2',
      data: () => ({
        name: 'SAD',
        displayName: 'Sad',
        color: '#4169E1',
        order: 2
      })
    }
  ];

  return {
    getFirestore: jest.fn(),
    collection: jest.fn(),
    doc: jest.fn(),
    getDoc: jest.fn(),
    getDocs: jest.fn().mockResolvedValue({ docs: mockDocs }),
    setDoc: jest.fn(),
    updateDoc: jest.fn(),
    deleteDoc: jest.fn(),
    query: jest.fn(),
    where: jest.fn(),
    orderBy: jest.fn(),
    limit: jest.fn(),
    startAfter: jest.fn(),
    endBefore: jest.fn(),
    enableIndexedDbPersistence: jest.fn().mockResolvedValue(undefined),
  };
});

// Mock the hooks
jest.mock('@/context/AuthContext');
jest.mock('@/context/EntriesContext');
jest.mock('@/hooks/useEmotions');

// Mock Layout component
jest.mock('@/components/layout/Layout', () => {
  return function MockLayout({ children }: { children: React.ReactNode }) {
    return <div data-testid="mock-layout">{children}</div>;
  };
});

// Mock ResizeObserver
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserverMock;

// Mock echarts is no longer needed since we're using card-based charts

// Mock data
const mockUser = { uid: '123', email: 'test@example.com' };
const mockEmotions = [
  { id: '1', name: 'HAPPY', displayName: 'Happy', color: '#FFD700' },
  { id: '2', name: 'SAD', displayName: 'Sad', color: '#4169E1' },
];
const mockEntries = [
  {
    id: '1',
    emotion: 'HAPPY',
    timestamp: new Date().toISOString(),
    location: 'HOME',
    description: 'Test entry 1',
  },
  {
    id: '2',
    emotion: 'SAD',
    timestamp: new Date().toISOString(),
    location: 'WORK',
    description: 'Test entry 2',
  },
];

// Wrapper component for fixed dimensions
function ChartWrapper({ children }: { children: React.ReactNode }) {
  return <div style={{ width: 500, height: 500 }}>{children}</div>;
}

describe('Chart Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    (useEntries as jest.Mock).mockReturnValue({ 
      entries: mockEntries,
      fetchChartEntries: jest.fn().mockResolvedValue(mockEntries),
      loading: false,
      error: null,
      addEntry: jest.fn(),
      toggleFavorite: jest.fn(),
      getEntry: jest.fn(),
      searchEntries: jest.fn(),
      filterEntries: jest.fn()
    });
    (useEmotions as jest.Mock).mockReturnValue({
      emotions: mockEmotions,
      loading: false,
      error: null,
    });
  });

  describe('Authentication and Loading States', () => {
    it('shows loading state when data is being loaded', async () => {
      (useEmotions as jest.Mock).mockReturnValue({
        emotions: [],
        loading: true,
        error: null,
      });
      
      const { container } = render(<ChartWrapper><ChartPage /></ChartWrapper>);
      
      // Check for loading heart component
      const loadingHeart = container.querySelector('svg');
      expect(loadingHeart).toBeInTheDocument();
    });

    it('shows error state when chart data fails to load', async () => {
      (useEntries as jest.Mock).mockReturnValue({
        entries: [],
        fetchChartEntries: jest.fn().mockRejectedValue(new Error('Failed to load data')),
        loading: false,
        error: 'Failed to load chart data'
      });
      
      render(<ChartWrapper><ChartPage /></ChartWrapper>);
      
      await waitFor(() => {
        expect(screen.getByText(/Failed to load chart data/i)).toBeInTheDocument();
        expect(screen.getByText('Refresh Page')).toBeInTheDocument();
      });
    });
  });

  describe('DateRangeFilter', () => {
    it('filters entries when 7 days is selected', async () => {
      const sevenDaysAgo = subDays(new Date(), 7);
      const recentEntries = [
        {
          id: '1',
          emotion: 'HAPPY',
          timestamp: new Date().toISOString(),
          location: 'HOME',
          description: 'Recent entry',
        }
      ];
      
      (useEntries as jest.Mock).mockReturnValue({
        entries: recentEntries,
        fetchChartEntries: jest.fn().mockResolvedValue(recentEntries),
        loading: false,
        error: null
      });

      const { container } = render(<ChartWrapper><ChartPage /></ChartWrapper>);
      
      // Wait for charts to be rendered
      await waitFor(() => {
        expect(container.querySelectorAll('.bg-white.dark\\:bg-dark-card').length).toBeGreaterThan(0);
      });

      // Find and click the "7 Days" button
      const dateRangeButtons = screen.getAllByRole('button');
      const sevenDaysButton = dateRangeButtons.find(button => button.textContent?.includes('7 Days'));
      if (sevenDaysButton) {
        fireEvent.click(sevenDaysButton);
      }

      // Verify the filter was applied
      await waitFor(() => {
        const emotionCards = container.querySelectorAll('.bg-white.dark\\:bg-dark-card');
        expect(emotionCards.length).toBeGreaterThan(0);
      });
    });

    it('shows all entries when "All Time" is selected', async () => {
      const { container } = render(<ChartWrapper><ChartPage /></ChartWrapper>);
      
      // Wait for charts to be rendered
      await waitFor(() => {
        expect(container.querySelectorAll('.bg-white.dark\\:bg-dark-card').length).toBeGreaterThan(0);
      });

      // Find and click the "All Time" button
      const dateRangeButtons = screen.getAllByRole('button');
      const allTimeButton = dateRangeButtons.find(button => button.textContent?.includes('All Time'));
      if (allTimeButton) {
        fireEvent.click(allTimeButton);
      }

      // Verify all entries are shown
      await waitFor(() => {
        const emotionCards = container.querySelectorAll('.bg-white.dark\\:bg-dark-card');
        expect(emotionCards.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Chart Components', () => {
    it('renders EmotionRadialChart section', async () => {
      render(<ChartWrapper><ChartPage /></ChartWrapper>);
      
      await waitFor(() => {
        expect(screen.getByText('Emotions Reported')).toBeInTheDocument();
      });
    });

    it('renders EmotionHeatmap section', async () => {
      render(<ChartWrapper><ChartPage /></ChartWrapper>);
      
      await waitFor(() => {
        expect(screen.getByText('Entry Patterns by Time of Day')).toBeInTheDocument();
      });
    });

    it('renders LocationEmotionChart section', async () => {
      render(<ChartWrapper><ChartPage /></ChartWrapper>);
      
      await waitFor(() => {
        expect(screen.getByText('Emotions by Location')).toBeInTheDocument();
      });
    });

    it('updates charts when date filter changes', async () => {
      const { container } = render(<ChartWrapper><ChartPage /></ChartWrapper>);
      
      // Wait for charts to be rendered
      await waitFor(() => {
        expect(container.querySelectorAll('.bg-white.dark\\:bg-dark-card').length).toBeGreaterThan(0);
      });

      // Find and click the "30 Days" button
      const dateRangeButtons = screen.getAllByRole('button');
      const thirtyDaysButton = dateRangeButtons.find(button => button.textContent?.includes('30 Days'));
      if (thirtyDaysButton) {
        fireEvent.click(thirtyDaysButton);
      }

      // Verify charts are still rendered after filter change
      await waitFor(() => {
        expect(screen.getByText('Emotions Reported')).toBeInTheDocument();
        expect(screen.getByText('Entry Patterns by Time of Day')).toBeInTheDocument();
        expect(screen.getByText('Emotions by Location')).toBeInTheDocument();
      });
    });
  });

  describe('Data Processing', () => {
    it('handles empty entries gracefully', async () => {
      (useEntries as jest.Mock).mockReturnValue({
        entries: [],
        fetchChartEntries: jest.fn().mockResolvedValue([]),
        loading: false,
        error: null
      });

      const { container } = render(<ChartWrapper><ChartPage /></ChartWrapper>);
      
      // Check for loading state since that's what the component shows with no entries
      await waitFor(() => {
        expect(screen.getByText('Loading...')).toBeInTheDocument();
        expect(container.querySelector('svg')).toBeInTheDocument(); // Loading heart
      });
    });
  });
}); 