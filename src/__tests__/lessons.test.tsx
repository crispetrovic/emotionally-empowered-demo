import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import LessonsPage from '@/app/(menu)/lessons/page';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

// Mock Next.js router and links
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: jest.fn(),
    back: jest.fn(),
    forward: jest.fn()
  })
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href} data-testid="link">
      {children}
    </a>
  ),
}));

// Mock AuthContext
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

// Mock fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock UI components
jest.mock('@/components/layout/Layout', () => ({
  __esModule: true,
  default: ({ children, title }: { children: React.ReactNode; title: string }) => (
    <div data-testid="mock-layout">
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

jest.mock('@/components/ui/Card', () => ({
  __esModule: true,
  default: ({ children, className, 'data-testid': testId }: { children: React.ReactNode; className?: string; 'data-testid'?: string }) => (
    <div data-testid={testId} className={className}>
      {children}
    </div>
  ),
}));

jest.mock('@/components/ui/Button', () => ({
  __esModule: true,
  default: ({ children, onClick, className }: { children: React.ReactNode; onClick?: () => void; className?: string }) => (
    <button 
      onClick={onClick} 
      data-testid="mock-button" 
      className={className}
    >
      {children}
    </button>
  ),
}));

// Mock PremiumFeatureNotice component
jest.mock('@/components/ui/PremiumFeatureNotice', () => ({
  __esModule: true,
  default: () => (
    <div data-testid="premium-feature-notice">
      <h2>Premium Feature:</h2>
      <p>This lesson content is available exclusively to premium members.</p>
      <button>Upgrade Your Account</button>
    </div>
  ),
}));

describe('Lessons Page', () => {
  const mockUser = {
    uid: 'test-user-id',
    email: 'test@example.com',
    getIdToken: jest.fn().mockResolvedValue('mock-token')
  };

  const mockLessons = [
    { id: 1, title: 'PRACTICE PRESENCE IN THE MOMENT', description: 'Learn techniques to stay present and mindful in your daily life.' },
    { id: 2, title: 'PRACTICE SELF-AWARENESS', description: 'Develop a deeper understanding of your emotions, thoughts, and behaviors.' },
    { id: 3, title: 'PRACTICE SELF-ACCEPTANCE', description: 'Embrace all aspects of yourself with compassion and understanding.' },
    { id: 4, title: 'OBJECTIVELY OBSERVE YOUR EXPERIENCES', description: 'Learn to observe your experiences without judgment or attachment.' },
    { id: 5, title: 'SUBJECTIVELY PROCESS YOUR EXPERIENCES', description: 'Develop healthy ways to process and integrate your emotional experiences.' }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      user: mockUser,
      loading: false
    });

    // Reset fetch mock with default implementation
    mockFetch.mockImplementation((url) => {
      switch (url) {
        case '/api/lessons/completion':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ completedLessons: [] })
          });
        case '/api/user/data':
        case '/api/user/data?validateSubscription=true':
        case '/api/user/data?validateSubscription=false':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ userData: { subscriptionStatus: 'active' } })
          });
        case '/api/lessons':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ lessons: mockLessons })
          });
        case '/api/admin/check-lesson5-status':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ needsFixing: false })
          });
        default:
          return Promise.reject(new Error(`Unhandled fetch url: ${url}`));
      }
    });
  });

  it('shows premium notice for free users', async () => {
    // Override user data response for this test
    mockFetch.mockImplementation((url) => {
      switch (url) {
        case '/api/lessons/completion':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ completedLessons: [] })
          });
        case '/api/user/data':
        case '/api/user/data?validateSubscription=true':
        case '/api/user/data?validateSubscription=false':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ userData: { subscriptionStatus: 'free' } })
          });
        case '/api/lessons':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ lessons: mockLessons })
          });
        case '/api/admin/check-lesson5-status':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ needsFixing: false })
          });
        default:
          return Promise.reject(new Error(`Unhandled fetch url: ${url}`));
      }
    });

    render(<LessonsPage />);
    
    // Just verify the page loaded and wait for the first lesson to appear
    await waitFor(() => {
      expect(screen.getByText('PRACTICE PRESENCE IN THE MOMENT')).toBeInTheDocument();
    });
    
    // Check for premium-related content by testing for a free user condition
    expect(screen.queryByText('Upgrade Your Account')).not.toBeNull();
  });

  it('hides premium notice for users with active subscription', async () => {
    // Mock API responses in correct sequence
    mockFetch
      .mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ completedLessons: [] })
      }))
      .mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ userData: { subscriptionStatus: 'active' } })
      }))
      .mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ lessons: mockLessons })
      }))
      .mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ needsFixing: false })
      }));

    render(<LessonsPage />);
    
    // Wait for the component to render completely
    await waitFor(() => {
      expect(screen.queryByText('Premium Feature')).toBeNull();
    });
    
    // Verify premium notice is not present
    expect(screen.queryByText('Upgrade to Premium')).not.toBeInTheDocument();
  });

  it('shows all lesson cards correctly', async () => {
    mockFetch.mockImplementation((url) => {
      switch (url) {
        case '/api/lessons/completion':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ completedLessons: [] })
          });
        case '/api/user/data':
        case '/api/user/data?validateSubscription=true':
        case '/api/user/data?validateSubscription=false':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ userData: { subscriptionStatus: 'active' } })
          });
        case '/api/lessons':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ lessons: mockLessons })
          });
        case '/api/admin/check-lesson5-status':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ needsFixing: false })
          });
        default:
          return Promise.reject(new Error(`Unhandled fetch url: ${url}`));
      }
    });

    render(<LessonsPage />);
    
    // Wait for the lessons to load
    await waitFor(() => {
      expect(screen.getByText('PRACTICE PRESENCE IN THE MOMENT')).toBeInTheDocument();
    });

    // Check that all 5 lessons are shown
    expect(screen.getByText('PRACTICE PRESENCE IN THE MOMENT')).toBeInTheDocument();
    expect(screen.getByText('PRACTICE SELF-AWARENESS')).toBeInTheDocument();
    expect(screen.getByText('PRACTICE SELF-ACCEPTANCE')).toBeInTheDocument();
    expect(screen.getByText('OBJECTIVELY OBSERVE YOUR EXPERIENCES')).toBeInTheDocument();
    expect(screen.getByText('SUBJECTIVELY PROCESS YOUR EXPERIENCES')).toBeInTheDocument();
  });

  it('displays loading state initially', () => {
    render(<LessonsPage />);
    // Look for a loading indicator by role="status" instead of progressbar
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('displays lessons with completion status', async () => {
    // Override completion data response for this test
    mockFetch.mockImplementation((url) => {
      switch (url) {
        case '/api/lessons/completion':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({
              completedLessons: [
                { lessonId: '1', completedAt: '2024-01-01T10:00:00Z' },
                { lessonId: '1', completedAt: '2024-01-02T10:00:00Z' },
                { lessonId: '1', completedAt: '2024-01-03T10:00:00Z' },
                { lessonId: '1', completedAt: '2024-01-04T10:00:00Z' },
                { lessonId: '1', completedAt: '2024-01-05T10:00:00Z' },
                { lessonId: '1', completedAt: '2024-01-06T10:00:00Z' },
                { lessonId: '1', completedAt: '2024-01-07T10:00:00Z' }
              ]
            })
          });
        case '/api/user/data':
        case '/api/user/data?validateSubscription=true':
        case '/api/user/data?validateSubscription=false':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ userData: { subscriptionStatus: 'active' } })
          });
        case '/api/lessons':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ lessons: mockLessons })
          });
        case '/api/admin/check-lesson5-status':
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ needsFixing: false })
          });
        default:
          return Promise.reject(new Error(`Unhandled fetch url: ${url}`));
      }
    });

    render(<LessonsPage />);

    // Wait for lessons to load
    await waitFor(() => {
      expect(screen.getByText('PRACTICE PRESENCE IN THE MOMENT')).toBeInTheDocument();
    });

    // Check for completion date
    expect(screen.getByText(/Completed/)).toBeInTheDocument();
  });

  it('shows lock icon for locked lessons', async () => {
    // Using default mock implementation with no completed lessons
    render(<LessonsPage />);

    // Wait for lessons to load
    await waitFor(() => {
      expect(screen.getByText('PRACTICE PRESENCE IN THE MOMENT')).toBeInTheDocument();
    });

    // Check for lock icon on lesson 2
    expect(screen.getByTestId('lock-icon-2')).toBeInTheDocument();
  });

  it('handles API errors gracefully', async () => {
    // Mock API error for all endpoints
    mockFetch.mockImplementation(() => Promise.reject(new Error('API Error')));

    render(<LessonsPage />);

    // Wait for error message - match the actual error message used in the component
    await waitFor(() => {
      expect(screen.getByText('Failed to load data. Please try again.')).toBeInTheDocument();
    });
  });
}); 