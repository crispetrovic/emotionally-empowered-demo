import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import EmotionJourney from '@/components/home/EmotionJourney';
import { useEntries } from '@/context/EntriesContext';
import { useEmotions } from '@/hooks/useEmotions';
import { subDays } from 'date-fns';

// Mock the hooks
jest.mock('@/context/EntriesContext', () => ({
  useEntries: jest.fn()
}));

jest.mock('@/hooks/useEmotions', () => ({
  useEmotions: jest.fn()
}));

// Mock ResizeObserver
class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserver;

describe('EmotionJourney', () => {
  const mockEmotions = [
    { id: 'happy', name: 'HAPPY', displayName: 'Happy', color: '#8BC34A' },
    { id: 'sad', name: 'SAD', displayName: 'Sad', color: '#673AB7' }
  ];

  const today = new Date();
  const mockEntries = [
    // Today - 3 entries
    {
      id: '1',
      emotion: 'HAPPY',
      location: 'HOME',
      timestamp: today.toISOString(),
      summary: 'Entry 1'
    },
    {
      id: '2',
      emotion: 'SAD',
      location: 'WORK',
      timestamp: today.toISOString(),
      summary: 'Entry 2'
    },
    {
      id: '3',
      emotion: 'HAPPY',
      location: 'HOME',
      timestamp: today.toISOString(),
      summary: 'Entry 3'
    },
    {
      id: '4',
      emotion: 'SAD',
      location: 'WORK',
      timestamp: today.toISOString(),
      summary: 'Entry 4'
    },
    {
      id: '5',
      emotion: 'HAPPY',
      location: 'HOME',
      timestamp: today.toISOString(),
      summary: 'Entry 5'
    },
    // Yesterday - 2 entries
    {
      id: '6',
      emotion: 'HAPPY',
      location: 'HOME',
      timestamp: subDays(today, 1).toISOString(),
      summary: 'Entry 6'
    },
    {
      id: '7',
      emotion: 'SAD',
      location: 'WORK',
      timestamp: subDays(today, 1).toISOString(),
      summary: 'Entry 7'
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (useEmotions as jest.Mock).mockReturnValue({
      emotions: mockEmotions,
      loading: false,
      error: null
    });
    (useEntries as jest.Mock).mockReturnValue({
      entries: mockEntries
    });

    // Mock window.innerWidth for mobile/desktop testing
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024 // Default to desktop
    });
  });

  it('renders the correct number of days', () => {
    render(<EmotionJourney />);
    const days = screen.getAllByText(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/);
    expect(days).toHaveLength(5); // Should show last 5 days
  });

  it('shows correct number of entries for each day', () => {
    render(<EmotionJourney />);
    
    // Today should have 4 entries visible (desktop max) with +1 indicator
    const todayEntries = screen.getAllByTestId(/^entry-4-[0-3]$/);
    expect(todayEntries).toHaveLength(4);
    expect(screen.getByText('+1')).toBeInTheDocument();

    // Yesterday should have 2 entries visible
    const yesterdayEntries = screen.getAllByTestId(/^entry-3-[0-1]$/);
    expect(yesterdayEntries).toHaveLength(2);
  });

  it('expands to show all entries when clicking +N button', async () => {
    render(<EmotionJourney />);
    
    // Initially shows 4 entries with +1 indicator
    expect(screen.getAllByTestId(/^entry-4-[0-3]$/)).toHaveLength(4);
    const expandButton = screen.getByText('+1');
    
    // Click expand button
    fireEvent.click(expandButton);
    
    // Should now show all 5 entries
    await waitFor(() => {
      expect(screen.getAllByTestId(/^entry-4-[0-4]$/)).toHaveLength(5);
      expect(screen.queryByText('+1')).not.toBeInTheDocument();
    });
  });

  it('collapses expanded entries when clicking close button', async () => {
    render(<EmotionJourney />);
    
    // Expand first
    fireEvent.click(screen.getByText('+1'));
    
    // Click collapse button
    const collapseButton = screen.getByLabelText('Collapse entries');
    fireEvent.click(collapseButton);
    
    // Should be back to 4 entries with +1 indicator
    await waitFor(() => {
      expect(screen.getAllByTestId(/^entry-4-[0-3]$/)).toHaveLength(4);
      expect(screen.getByText('+1')).toBeInTheDocument();
    });
  });

  it('adjusts max visible entries based on screen size', async () => {
    // Start with desktop
    render(<EmotionJourney />);
    expect(screen.getAllByTestId(/^entry-4-[0-3]$/)).toHaveLength(4);
    
    // Switch to mobile
    window.innerWidth = 500;
    fireEvent.resize(window);
    
    // Should now show 3 entries with +2 indicator
    await waitFor(() => {
      expect(screen.getAllByTestId(/^entry-4-[0-2]$/)).toHaveLength(3);
      expect(screen.getByText('+2')).toBeInTheDocument();
    });
  });

  it('maintains expanded state when screen size changes', async () => {
    render(<EmotionJourney />);
    
    // Expand on desktop
    fireEvent.click(screen.getByText('+1'));
    expect(screen.getAllByTestId(/^entry-4-[0-4]$/)).toHaveLength(5);
    
    // Switch to mobile
    window.innerWidth = 500;
    fireEvent.resize(window);
    
    // Should still show all 5 entries
    await waitFor(() => {
      expect(screen.getAllByTestId(/^entry-4-[0-4]$/)).toHaveLength(5);
      expect(screen.queryByText('+2')).not.toBeInTheDocument();
    });
  });

  it('resets expanded state when component unmounts', () => {
    const { unmount } = render(<EmotionJourney />);
    
    // Expand entries
    fireEvent.click(screen.getByText('+1'));
    expect(screen.getAllByTestId(/^entry-4-[0-4]$/)).toHaveLength(5);
    
    // Unmount and remount
    unmount();
    render(<EmotionJourney />);
    
    // Should be back to collapsed state
    expect(screen.getAllByTestId(/^entry-4-[0-3]$/)).toHaveLength(4);
    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  it('shows swipe-to-scroll hint on mobile but not on desktop', async () => {
    // Mobile view
    window.innerWidth = 375;
    fireEvent.resize(window);
    render(<EmotionJourney />);
    expect(screen.getByTestId('swipe-scroll-hint')).toBeInTheDocument();

    // Desktop view
    window.innerWidth = 1024;
    fireEvent.resize(window);
    render(<EmotionJourney />);
    expect(screen.queryByTestId('swipe-scroll-hint')).not.toBeInTheDocument();
  });
}); 