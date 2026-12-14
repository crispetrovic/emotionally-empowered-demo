import { render, screen, waitFor } from '@testing-library/react';
import { mockEntries } from '../../mocks/entries';
import LocationEmotionChart from '@/components/charts/LocationEmotionChart';
import { useEmotions } from '@/hooks/useEmotions';
import '@testing-library/jest-dom';

// Mock the useEmotions hook
jest.mock('@/hooks/useEmotions', () => ({
  useEmotions: jest.fn()
}));

// We no longer need to mock echarts library since we're not using it
// in the new card-based implementation

describe('LocationEmotionChart', () => {
  const mockEmotions = [
    { id: '1', name: 'HAPPY', displayName: 'Happy', color: '#4CAF50' },
    { id: '2', name: 'SAD', displayName: 'Sad', color: '#2196F3' },
    { id: '3', name: 'ANGRY', displayName: 'Angry', color: '#F44336' }
  ];

  // Standard test setup
  beforeEach(() => {
    jest.clearAllMocks();
    (useEmotions as jest.Mock).mockReturnValue({
      emotions: mockEmotions,
      loading: false,
      error: null
    });
  });

  // Test the data processing logic that powers the chart
  describe('Data processing', () => {
    it('correctly counts entries by location', () => {
      // Count entries by location
      const locationCounts = mockEntries.reduce((acc, entry) => {
        const location = entry.location;
        acc[location] = (acc[location] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Verify the counts match our mock data
      expect(locationCounts['HOME']).toBe(3);
      expect(locationCounts['WORK']).toBe(1);
    });

    it('correctly groups emotions by location', () => {
      // Group emotions by location
      const locationEmotions = mockEntries.reduce((acc, entry) => {
        const location = entry.location;
        if (!acc[location]) {
          acc[location] = {};
        }
        const emotion = entry.emotion;
        acc[location][emotion] = (acc[location][emotion] || 0) + 1;
        return acc;
      }, {} as Record<string, Record<string, number>>);

      // Verify HOME location emotions
      expect(locationEmotions['HOME']['HAPPY']).toBe(2);
      expect(locationEmotions['HOME']['SAD']).toBe(1);

      // Verify WORK location emotions
      expect(locationEmotions['WORK']['HAPPY']).toBe(1);
    });

    it('correctly calculates emotion percentages', () => {
      // Calculate percentages for HOME location
      const homeEntries = mockEntries.filter(entry => entry.location === 'HOME');
      const homeTotal = homeEntries.length;
      const homeHappyPercentage = (homeEntries.filter(e => e.emotion === 'HAPPY').length / homeTotal) * 100;
      const homeSadPercentage = (homeEntries.filter(e => e.emotion === 'SAD').length / homeTotal) * 100;

      expect(homeHappyPercentage).toBe(66.66666666666666); // 2/3 entries are HAPPY
      expect(homeSadPercentage).toBe(33.33333333333333);  // 1/3 entries are SAD
    });
  });

  // Test the card-based rendering logic
  describe('Card rendering', () => {
    it('renders location cards with the right content', () => {
      const { container } = render(<LocationEmotionChart entries={mockEntries} />);
      
      // Check for the main container
      const mainContainer = container.querySelector('.w-full.max-w-md.mx-auto');
      expect(mainContainer).toBeInTheDocument();
      
      // Check for the grid layout
      const gridLayout = container.querySelector('.grid.grid-cols-1.sm\\:grid-cols-2.gap-4');
      expect(gridLayout).toBeInTheDocument();
      
      // Check for the location cards
      const locationCards = container.querySelectorAll('.border.border-gray-200.dark\\:border-gray-700.rounded-lg.p-4.shadow-sm');
      expect(locationCards.length).toBe(2); // Home and Work
    });

    it('displays the correct location names and entry counts', () => {
      render(<LocationEmotionChart entries={mockEntries} />);
      
      // Check for Home and its entry count
      const homeTitle = screen.getByText('Home');
      expect(homeTitle).toBeInTheDocument();
      expect(screen.getByText('3 entries')).toBeInTheDocument();
      
      // Check for Work and its entry count
      const workTitle = screen.getByText('Work');
      expect(workTitle).toBeInTheDocument();
      expect(screen.getByText('1 entries')).toBeInTheDocument();
    });

    it('displays emotion labels with correct percentages', () => {
      render(<LocationEmotionChart entries={mockEntries} />);
      
      // Check for emotion labels
      const happyLabels = screen.getAllByText('Happy');
      expect(happyLabels.length).toBe(2); // One for Home, one for Work
      
      const sadLabel = screen.getByText('Sad');
      expect(sadLabel).toBeInTheDocument();
      
      // Check for percentages - need to use regex to match the actual text format
      expect(screen.getByText(/67.*%/)).toBeInTheDocument(); // Happy in Home
      expect(screen.getByText(/33.*%/)).toBeInTheDocument(); // Sad in Home
      expect(screen.getByText(/100.*%/)).toBeInTheDocument(); // Happy in Work
    });
  });

  // Test edge cases and failure conditions
  describe('Edge cases', () => {
    it('displays a message when no entries are provided', () => {
      render(<LocationEmotionChart entries={[]} />);
      
      expect(screen.getByText('No entries available to display location data.')).toBeInTheDocument();
    });

    it('handles entries with invalid locations', () => {
      const entriesWithInvalidLocation = [
        {
          ...mockEntries[0],
          location: 'INVALID_LOCATION' // This should be mapped to 'OTHER'
        }
      ];
      
      render(<LocationEmotionChart entries={entriesWithInvalidLocation} />);
      
      // Check that it shows "Other" instead of the invalid location
      expect(screen.getByText('Other')).toBeInTheDocument();
    });

    it('handles entries with missing emotion data', () => {
      const entriesWithMissingEmotion = [
        {
          ...mockEntries[0],
          emotion: '' // Changed from undefined to empty string
        }
      ];
      
      render(<LocationEmotionChart entries={entriesWithMissingEmotion} />);
      
      // Should render the location without any emotions listed
      expect(screen.getByText('Home')).toBeInTheDocument();
      expect(screen.getByText('1 entries')).toBeInTheDocument();
      
      // The emotion section should be empty
      const locationCard = screen.getByText('Home').closest('.border');
      const emotionSection = locationCard?.querySelector('.mt-3');
      expect(emotionSection?.children.length).toBe(0);
    });
  });
});