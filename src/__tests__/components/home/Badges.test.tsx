import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import Badges from '@/components/home/Badges';
import { useAuth } from '@/context/AuthContext';

// Mock the AuthContext
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

// Mock fetch API
global.fetch = jest.fn();

describe('Badges Component', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
    
    // Mock the useAuth hook with a default authenticated user
    (useAuth as jest.Mock).mockReturnValue({
      user: { 
        uid: 'test-user',
        getIdToken: jest.fn().mockResolvedValue('mock-token') 
      }
    });
    
    // Mock fetch to return empty completions by default
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ completions: [] })
    });
  });

  it('renders the badges section correctly', () => {
    render(<Badges />);
    
    // Check for section title
    expect(screen.getByText('Badges')).toBeInTheDocument();
    
    // Check for all three badges
    expect(screen.getByText('Complete Lessons')).toBeInTheDocument();
    expect(screen.getByText('Badge 2')).toBeInTheDocument();
    expect(screen.getByText('Badge 3')).toBeInTheDocument();
  });

  it('displays the first badge as incomplete by default', async () => {
    render(<Badges />);
    
    // Check that the first badge shows as incomplete
    const completeLessonsBadge = screen.getByText('Complete Lessons').closest('div');
    expect(completeLessonsBadge).toBeInTheDocument();
    
    // Check for incomplete message
    expect(screen.getByText('Complete all 5 lessons')).toBeInTheDocument();
    
    // Verify the badge has incomplete styling
    const badgeIcon = completeLessonsBadge?.querySelector('div');
    expect(badgeIcon).toHaveClass('bg-gray-100');
    expect(badgeIcon).toHaveClass('border-dashed');
  });
  
  it('displays the first badge as completed when all lessons are completed', async () => {
    // Mock fetch to return completed lessons
    const completedLessons = [
      { lessonId: '1', completedAt: '2023-01-01T00:00:00.000Z' },
      { lessonId: '2', completedAt: '2023-01-02T00:00:00.000Z' },
      { lessonId: '3', completedAt: '2023-01-03T00:00:00.000Z' },
      { lessonId: '4', completedAt: '2023-01-04T00:00:00.000Z' },
      { lessonId: '5', completedAt: '2023-01-05T00:00:00.000Z' }
    ];
    
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ completions: completedLessons })
    });
    
    render(<Badges />);
    
    // The component will be in loading state initially
    // Wait for the completion date to appear (the date of the last completed lesson)
    const expectedDate = new Date('2023-01-05').toLocaleDateString();
    
    // We need to wait for the async data to be processed
    await screen.findByText(expectedDate);
    
    // Verify the badge has completed styling
    const completeLessonsBadge = screen.getByText('Complete Lessons').closest('div');
    const badgeIcon = completeLessonsBadge?.querySelector('div');
    expect(badgeIcon).toHaveClass('bg-purple-600');
  });

  it('displays other badges as incomplete', () => {
    render(<Badges />);
    
    // Check Badge 2 and Badge 3
    const incompleteBadges = screen.getAllByText(/Badge [23]/).map(badge => 
      badge.closest('div')?.querySelector('div')
    );
    
    incompleteBadges.forEach(badge => {
      expect(badge).toHaveClass('bg-gray-100');
      expect(badge).toHaveClass('text-gray-400');
      expect(badge).toHaveClass('border-2', 'border-dashed', 'border-gray-300');
    });
    
    expect(screen.getAllByText('Coming Soon')).toHaveLength(2);
  });

  it('maintains correct layout structure', () => {
    const { container } = render(<Badges />);
    
    // Check for grid layout
    const grid = container.querySelector('.grid');
    expect(grid).toHaveClass('grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8');
    
    // Check for background and shadow
    const badgeContainer = container.querySelector('.bg-white\\/50');
    expect(badgeContainer).toHaveClass('backdrop-blur-sm', 'rounded-lg', 'p-6', 'shadow-sm');
  });
}); 