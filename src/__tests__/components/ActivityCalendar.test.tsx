import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ActivityCalendar from '@/components/home/ActivityCalendar';
import { useEntries } from '@/context/EntriesContext';
import { useAuth } from '@/context/AuthContext';
import { subDays, format } from 'date-fns';

// Mock the hooks
jest.mock('@/context/EntriesContext', () => ({
  useEntries: jest.fn()
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

// Mock window inner width for testing responsive behavior
const originalInnerWidth = window.innerWidth;
const setMobileView = () => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 600 });
  window.dispatchEvent(new Event('resize'));
};

const setDesktopView = () => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1024 });
  window.dispatchEvent(new Event('resize'));
};

describe('ActivityCalendar', () => {
  const mockNow = new Date('2024-03-15T12:00:00Z');
  const mockJoinDate = new Date('2024-02-15T12:00:00Z');
  
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock current date
    jest.useFakeTimers();
    jest.setSystemTime(mockNow);
    
    // Default to desktop view
    setDesktopView();
  });

  afterEach(() => {
    jest.useRealTimers();
    // Reset window innerWidth
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: originalInnerWidth });
  });

  it('renders correctly with no entries on desktop', () => {
    (useEntries as jest.Mock).mockReturnValue({
      entries: []
    });
    (useAuth as jest.Mock).mockReturnValue({
      user: {
        metadata: {
          creationTime: mockJoinDate.toISOString()
        }
      }
    });

    render(<ActivityCalendar />);

    // Check title and subtitle for desktop (90 days)
    expect(screen.getByText('Entries by date (last 90 days)')).toBeInTheDocument();
    expect(screen.getByText(`You joined on ${format(mockJoinDate, 'MM/dd/yy')}`)).toBeInTheDocument();

    // Check legend
    expect(screen.getByText('No entries')).toBeInTheDocument();
    expect(screen.getByText('Emotionally Empowered')).toBeInTheDocument();
  });

  it('renders correctly with no entries on mobile', () => {
    // Set mobile view
    setMobileView();
    
    (useEntries as jest.Mock).mockReturnValue({
      entries: []
    });
    (useAuth as jest.Mock).mockReturnValue({
      user: {
        metadata: {
          creationTime: mockJoinDate.toISOString()
        }
      }
    });

    render(<ActivityCalendar />);

    // Check title and subtitle for mobile (60 days)
    expect(screen.getByText('Entries by date (last 60 days)')).toBeInTheDocument();
    expect(screen.getByText(`You joined on ${format(mockJoinDate, 'MM/dd/yy')}`)).toBeInTheDocument();
  });

  it('renders correct number of days on desktop (90 days)', () => {
    (useEntries as jest.Mock).mockReturnValue({
      entries: []
    });
    (useAuth as jest.Mock).mockReturnValue({
      user: {
        metadata: {
          creationTime: mockJoinDate.toISOString()
        }
      }
    });

    render(<ActivityCalendar />);

    // Should show 90 squares (one for each day) on desktop
    const squares = screen.getAllByTitle(/.*: 0 entries/);
    expect(squares).toHaveLength(90);

    // Should show correct month labels
    expect(screen.getByText('Jan')).toBeInTheDocument();
    expect(screen.getByText('Feb')).toBeInTheDocument();
    expect(screen.getByText('Mar')).toBeInTheDocument();
  });
  
  it('renders correct number of days on mobile (60 days)', () => {
    // Set mobile view
    setMobileView();
    
    (useEntries as jest.Mock).mockReturnValue({
      entries: []
    });
    (useAuth as jest.Mock).mockReturnValue({
      user: {
        metadata: {
          creationTime: mockJoinDate.toISOString()
        }
      }
    });

    render(<ActivityCalendar />);

    // Should show 60 squares (one for each day) on mobile
    const squares = screen.getAllByTitle(/.*: 0 entries/);
    expect(squares).toHaveLength(60);
  });

  it('correctly counts and displays entries', () => {
    const mockEntries = [
      { timestamp: mockNow.toISOString(), id: '1' },
      { timestamp: mockNow.toISOString(), id: '2' },
      { timestamp: subDays(mockNow, 1).toISOString(), id: '3' },
      { timestamp: subDays(mockNow, 2).toISOString(), id: '4' },
      { timestamp: subDays(mockNow, 2).toISOString(), id: '5' },
      { timestamp: subDays(mockNow, 2).toISOString(), id: '6' },
      { timestamp: subDays(mockNow, 3).toISOString(), id: '7' },
      { timestamp: subDays(mockNow, 3).toISOString(), id: '8' },
      { timestamp: subDays(mockNow, 3).toISOString(), id: '9' },
      { timestamp: subDays(mockNow, 3).toISOString(), id: '10' },
    ] as any[];

    (useEntries as jest.Mock).mockReturnValue({
      entries: mockEntries
    });
    (useAuth as jest.Mock).mockReturnValue({
      user: {
        metadata: {
          creationTime: mockJoinDate.toISOString()
        }
      }
    });

    render(<ActivityCalendar />);

    // Check specific days have correct entry counts
    expect(screen.getByTitle(`${format(mockNow, 'MMM d')}: 2 entries`)).toBeInTheDocument();
    expect(screen.getByTitle(`${format(subDays(mockNow, 1), 'MMM d')}: 1 entries`)).toBeInTheDocument();
    expect(screen.getByTitle(`${format(subDays(mockNow, 2), 'MMM d')}: 3 entries`)).toBeInTheDocument();
    expect(screen.getByTitle(`${format(subDays(mockNow, 3), 'MMM d')}: 4 entries`)).toBeInTheDocument();
  });

  it('applies correct color classes based on entry count', () => {
    const mockEntries = [
      { timestamp: mockNow.toISOString(), id: '1' }, // 1 entry
      { timestamp: subDays(mockNow, 1).toISOString(), id: '2' },
      { timestamp: subDays(mockNow, 1).toISOString(), id: '3' }, // 2 entries
      { timestamp: subDays(mockNow, 2).toISOString(), id: '4' },
      { timestamp: subDays(mockNow, 2).toISOString(), id: '5' },
      { timestamp: subDays(mockNow, 2).toISOString(), id: '6' }, // 3 entries
      { timestamp: subDays(mockNow, 3).toISOString(), id: '7' },
      { timestamp: subDays(mockNow, 3).toISOString(), id: '8' },
      { timestamp: subDays(mockNow, 3).toISOString(), id: '9' },
      { timestamp: subDays(mockNow, 3).toISOString(), id: '10' }, // 4 entries
      { timestamp: subDays(mockNow, 4).toISOString(), id: '11' },
      { timestamp: subDays(mockNow, 4).toISOString(), id: '12' },
      { timestamp: subDays(mockNow, 4).toISOString(), id: '13' },
      { timestamp: subDays(mockNow, 4).toISOString(), id: '14' },
      { timestamp: subDays(mockNow, 4).toISOString(), id: '15' }, // 5 entries
      { timestamp: subDays(mockNow, 5).toISOString(), id: '16' },
      { timestamp: subDays(mockNow, 5).toISOString(), id: '17' },
      { timestamp: subDays(mockNow, 5).toISOString(), id: '18' },
      { timestamp: subDays(mockNow, 5).toISOString(), id: '19' },
      { timestamp: subDays(mockNow, 5).toISOString(), id: '20' },
      { timestamp: subDays(mockNow, 5).toISOString(), id: '21' }, // 6 entries
    ] as any[];

    (useEntries as jest.Mock).mockReturnValue({
      entries: mockEntries
    });
    (useAuth as jest.Mock).mockReturnValue({
      user: {
        metadata: {
          creationTime: mockJoinDate.toISOString()
        }
      }
    });

    render(<ActivityCalendar />);

    // Check color classes for different entry counts
    const oneEntry = screen.getByTitle(`${format(mockNow, 'MMM d')}: 1 entries`);
    expect(oneEntry).toHaveClass('bg-purple-200', 'border-purple-400');

    const twoEntries = screen.getByTitle(`${format(subDays(mockNow, 1), 'MMM d')}: 2 entries`);
    expect(twoEntries).toHaveClass('bg-purple-300', 'border-purple-500');

    const threeEntries = screen.getByTitle(`${format(subDays(mockNow, 2), 'MMM d')}: 3 entries`);
    expect(threeEntries).toHaveClass('bg-purple-300', 'border-purple-500');

    const fourEntries = screen.getByTitle(`${format(subDays(mockNow, 3), 'MMM d')}: 4 entries`);
    expect(fourEntries).toHaveClass('bg-purple-400', 'border-purple-600');

    const fiveEntries = screen.getByTitle(`${format(subDays(mockNow, 4), 'MMM d')}: 5 entries`);
    expect(fiveEntries).toHaveClass('bg-purple-400', 'border-purple-600');

    const sixEntries = screen.getByTitle(`${format(subDays(mockNow, 5), 'MMM d')}: 6 entries`);
    expect(sixEntries).toHaveClass('bg-purple-500', 'border-purple-700');
  });

  it('shows join date indicator correctly', () => {
    (useEntries as jest.Mock).mockReturnValue({
      entries: []
    });
    (useAuth as jest.Mock).mockReturnValue({
      user: {
        metadata: {
          creationTime: mockJoinDate.toISOString()
        }
      }
    });

    render(<ActivityCalendar />);

    // Find the star icon on the join date
    const joinDateSquare = screen.getByTitle(`${format(mockJoinDate, 'MMM d')}: 0 entries`);
    const starIcon = joinDateSquare.parentElement?.querySelector('svg');
    expect(starIcon).toBeInTheDocument();
    expect(starIcon?.parentElement).toHaveClass('text-purple-500');
  });

  it('handles missing user data gracefully', () => {
    (useEntries as jest.Mock).mockReturnValue({
      entries: []
    });
    (useAuth as jest.Mock).mockReturnValue({
      user: null
    });

    render(<ActivityCalendar />);

    // Should still render the calendar but without join date
    expect(screen.getByText('Entries by date (last 90 days)')).toBeInTheDocument();
    expect(screen.queryByText(/You joined on/)).not.toBeInTheDocument();
  });
}); 