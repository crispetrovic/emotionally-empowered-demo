import React from 'react';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import LessonsPage from '@/app/(menu)/lessons/page';
import LessonPage from '@/app/(menu)/lessons/[id]/page';

// Mock Next.js router
jest.mock('next/navigation', () => {
  const actual = jest.requireActual('next/navigation');
  return {
    ...actual,
    useRouter: jest.fn(() => ({
      push: jest.fn(),
      refresh: jest.fn()
    })),
    useParams: jest.fn(() => ({ id: '2' }))
  };
});

// Mock fetch for API calls
global.fetch = jest.fn();

// Mock window.location
const originalLocation = window.location;
let locationMock: Partial<Location>;

beforeAll(() => {
  // Mock window.location
  locationMock = {
    href: '',
    origin: 'http://localhost:3000',
    replace: jest.fn()
  };
  Object.defineProperty(window, 'location', {
    writable: true,
    value: locationMock
  });
});

afterAll(() => {
  // Restore window.location
  Object.defineProperty(window, 'location', {
    writable: true,
    value: originalLocation
  });
});

// Mock components
jest.mock('@/components/layout/Layout', () => {
  return {
    __esModule: true,
    default: ({ children, title }: { children: React.ReactNode, title: string }) => (
      <div data-testid="mock-layout">
        <h1>{title}</h1>
        {children}
      </div>
    )
  };
});

jest.mock('@/components/ui/Card', () => {
  return {
    __esModule: true,
    default: ({ children, className }: { children: React.ReactNode, className?: string }) => (
      <div data-testid="mock-card" className={className}>{children}</div>
    )
  };
});

jest.mock('@/components/ui/LoadingSpinner', () => {
  return {
    __esModule: true,
    default: () => <div data-testid="mock-loading-spinner">Loading...</div>
  };
});

jest.mock('@/components/auth/SignInPrompt', () => {
  return {
    __esModule: true,
    default: () => <div data-testid="mock-signin-prompt">Please sign in</div>
  };
});

jest.mock('@/components/subscription/UpgradePrompt', () => {
  return {
    __esModule: true,
    default: ({ onClose }: { onClose: () => void }) => (
      <div data-testid="mock-upgrade-prompt">
        <h2>Upgrade to Premium</h2>
        <p>You've reached the free limit.</p>
        <button onClick={onClose} data-testid="maybe-later-button">Maybe Later</button>
      </div>
    )
  };
});

jest.mock('@/components/lessons/ChallengeCompletion', () => {
  return {
    __esModule: true,
    default: ({ lessonId }: { lessonId: number }) => (
      <div data-testid={`mock-challenge-completion-${lessonId}`}>Challenge Completion Component</div>
    )
  };
});

// Mock context hooks
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

jest.mock('@/context/OnboardingContext', () => ({
  useOnboarding: jest.fn(() => ({
    currentTourId: null,
    hasCompletedCurrentPageTour: true,
    startOnboarding: jest.fn()
  }))
}));

// Mock textToJsx and challengeToJsx
jest.mock('@/utils/textToJsx', () => ({
  textToJsx: jest.fn((text) => <div data-testid="mock-lesson-content">{text}</div>),
  challengeToJsx: jest.fn((text) => <div data-testid="mock-challenge-content">{text}</div>)
}));

describe('Lessons Subscription Limit', () => {
  const mockUser = {
    uid: 'test-user-id',
    email: 'test@example.com',
    getIdToken: jest.fn().mockResolvedValue('mock-token')
  };

  const mockRouter = {
    push: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset location mock
    locationMock.href = '';
    
    // Setup router mock
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    
    // Setup AuthContext mock
    (useAuth as jest.Mock).mockReturnValue({
      user: mockUser,
      loading: false
    });
  });

  it('shows upgrade prompt when clicking on lesson 2 without subscription', async () => {
    // Mock user without active subscription and lesson 1 completed (7 days)
    (global.fetch as jest.Mock).mockImplementation(async (url) => {
      if (url === '/api/user/data') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({
            userData: {
              subscriptionStatus: 'free',
              entryCount: 3
            }
          })
        };
      }
      if (url === '/api/lessons/completion') {
        // 7 unique days for lesson 1
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ 
            completedLessons: [
              { lessonId: '1', completedAt: '2023-01-01T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-02T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-03T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-04T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-05T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-06T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-07T10:00:00Z' }
            ] 
          })
        };
      }
      if (url === '/api/lessons') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ 
            lessons: [
              { id: 1, title: "Lesson 1", description: "Description 1" },
              { id: 2, title: "Lesson 2", description: "Description 2" },
              { id: 3, title: "Lesson 3", description: "Description 3" }
            ] 
          })
        };
      }
      if (url.includes('/api/admin/check-lesson5-status')) {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ needsFixing: false })
        };
      }
      return { ok: true, json: jest.fn().mockResolvedValue({}) };
    });

    render(<LessonsPage />);
    
    // Wait for the lessons to load
    await waitFor(() => {
      expect(screen.getByText('Lesson 2')).toBeInTheDocument();
    });

    // Lesson 2 should be clickable (but will trigger upgrade prompt)
    const lessonLink = screen.getByTestId('lesson-link-2');
    expect(lessonLink).toBeInTheDocument();

    // Click on lesson 2
    fireEvent.click(lessonLink);
    
    // Upgrade prompt should appear
    await waitFor(() => {
      expect(screen.getByTestId('mock-upgrade-prompt')).toBeInTheDocument();
    });
  });

  it('shows upgrade prompt when clicking on lesson 3 without subscription', async () => {
    // Mock user without active subscription and lessons 1-2 completed (7 days each)
    (global.fetch as jest.Mock).mockImplementation(async (url) => {
      if (url === '/api/user/data') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({
            userData: {
              subscriptionStatus: 'free',
              entryCount: 10
            }
          })
        };
      }
      if (url === '/api/lessons/completion') {
        // 7 unique days for lesson 1 and lesson 2
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ 
            completedLessons: [
              { lessonId: '1', completedAt: '2023-01-01T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-02T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-03T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-04T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-05T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-06T10:00:00Z' },
              { lessonId: '1', completedAt: '2023-01-07T10:00:00Z' },
              { lessonId: '2', completedAt: '2023-02-01T10:00:00Z' },
              { lessonId: '2', completedAt: '2023-02-02T10:00:00Z' },
              { lessonId: '2', completedAt: '2023-02-03T10:00:00Z' },
              { lessonId: '2', completedAt: '2023-02-04T10:00:00Z' },
              { lessonId: '2', completedAt: '2023-02-05T10:00:00Z' },
              { lessonId: '2', completedAt: '2023-02-06T10:00:00Z' },
              { lessonId: '2', completedAt: '2023-02-07T10:00:00Z' }
            ] 
          })
        };
      }
      if (url === '/api/lessons') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ 
            lessons: [
              { id: 1, title: "Lesson 1", description: "Description 1" },
              { id: 2, title: "Lesson 2", description: "Description 2" },
              { id: 3, title: "Lesson 3", description: "Description 3" }
            ] 
          })
        };
      }
      if (url.includes('/api/admin/check-lesson5-status')) {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ needsFixing: false })
        };
      }
      return { ok: true, json: jest.fn().mockResolvedValue({}) };
    });

    render(<LessonsPage />);
    
    // Wait for the lessons to load
    await waitFor(() => {
      expect(screen.getByText('Lesson 3')).toBeInTheDocument();
    });

    // Lesson 3 should be clickable (but will trigger upgrade prompt)
    const lessonLink = screen.getByTestId('lesson-link-3');
    expect(lessonLink).toBeInTheDocument();

    // Click on lesson 3
    fireEvent.click(lessonLink);
    
    // Upgrade prompt should appear
    await waitFor(() => {
      expect(screen.getByTestId('mock-upgrade-prompt')).toBeInTheDocument();
    });
  });

  it('shows upgrade prompt when directly accessing lesson 2 page without subscription', async () => {
    // Set params to lesson 2
    (useParams as jest.Mock).mockReturnValue({ id: '2' });

    // Mock user without active subscription
    (global.fetch as jest.Mock).mockImplementation(async (url) => {
      if (url === '/api/user/data') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({
            userData: {
              subscriptionStatus: 'free',
              entryCount: 3
            }
          })
        };
      }
      if (url === '/api/lessons/2') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ 
            lesson: {
              id: 2,
              title: "Lesson 2",
              description: "Description 2",
              content: "Content for lesson 2",
              challenge: "Challenge for lesson 2",
              showChallengeTimer: true
            }
          })
        };
      }
      return { ok: true, json: jest.fn().mockResolvedValue({}) };
    });

    render(<LessonPage />);
    
    // Wait for the lesson to load
    await waitFor(() => {
      expect(screen.getAllByText('Lesson 2')).toHaveLength(2);
    });

    // Upgrade prompt should appear
    await waitFor(() => {
      expect(screen.getByTestId('mock-upgrade-prompt')).toBeInTheDocument();
    });

    // Click on Maybe Later
    fireEvent.click(screen.getByTestId('maybe-later-button'));
    
    // Should navigate back to lessons list
    expect(mockRouter.push).toHaveBeenCalledWith('/lessons');
  });

  it('shows upgrade prompt when directly accessing lesson 3 page without subscription', async () => {
    // Set params to lesson 3
    (useParams as jest.Mock).mockReturnValue({ id: '3' });

    // Mock user without active subscription
    (global.fetch as jest.Mock).mockImplementation(async (url) => {
      if (url === '/api/user/data') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({
            userData: {
              subscriptionStatus: 'free',
              entryCount: 10
            }
          })
        };
      }
      if (url === '/api/lessons/3') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ 
            lesson: {
              id: 3,
              title: "Lesson 3",
              description: "Description 3",
              content: "Content for lesson 3",
              challenge: "Challenge for lesson 3",
              showChallengeTimer: true
            }
          })
        };
      }
      return { ok: true, json: jest.fn().mockResolvedValue({}) };
    });

    render(<LessonPage />);
    
    // Wait for the lesson to load and description to be visible
    await waitFor(() => {
      expect(screen.getByText('Description 3')).toBeInTheDocument();
    });

    // Upgrade prompt should appear
    await waitFor(() => {
      expect(screen.getByTestId('mock-upgrade-prompt')).toBeInTheDocument();
    });
  });

  it('does not show upgrade prompt for premium users on later lessons', async () => {
    // Set params to lesson 3
    (useParams as jest.Mock).mockReturnValue({ id: '3' });

    // Mock premium user with active subscription
    (global.fetch as jest.Mock).mockImplementation(async (url) => {
      if (url === '/api/user/data') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({
            userData: {
              subscriptionStatus: 'active',
              entryCount: 10
            }
          })
        };
      }
      if (url === '/api/lessons/3') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ 
            lesson: {
              id: 3,
              title: "Lesson 3",
              description: "Description 3",
              content: "Content for lesson 3",
              challenge: "Challenge for lesson 3",
              showChallengeTimer: true
            }
          })
        };
      }
      return { ok: true, json: jest.fn().mockResolvedValue({}) };
    });

    render(<LessonPage />);
    
    // Wait for the lesson description to load
    await waitFor(() => {
      expect(screen.getByText('Description 3')).toBeInTheDocument();
    });

    // Upgrade prompt should not appear
    expect(screen.queryByTestId('mock-upgrade-prompt')).not.toBeInTheDocument();
    
    // Challenge completion should be visible
    expect(screen.getByTestId('mock-challenge-completion-3')).toBeInTheDocument();
  });

  it('does not affect access to lesson 1 for free users', async () => {
    // Set params to lesson 1
    (useParams as jest.Mock).mockReturnValue({ id: '1' });

    // Mock free user
    (global.fetch as jest.Mock).mockImplementation(async (url) => {
      if (url === '/api/user/data') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({
            userData: {
              subscriptionStatus: 'free',
              entryCount: 3
            }
          })
        };
      }
      if (url === '/api/lessons/1') {
        return {
          ok: true,
          json: jest.fn().mockResolvedValue({ 
            lesson: {
              id: 1,
              title: "Lesson 1",
              description: "Description 1",
              content: "Content for lesson 1",
              challenge: "Challenge for lesson 1",
              showChallengeTimer: true
            }
          })
        };
      }
      return { ok: true, json: jest.fn().mockResolvedValue({}) };
    });

    render(<LessonPage />);
    
    // Wait for the lesson description to load
    await waitFor(() => {
      expect(screen.getByText('Description 1')).toBeInTheDocument();
    });

    // Upgrade prompt should not appear for lesson 1
    expect(screen.queryByTestId('mock-upgrade-prompt')).not.toBeInTheDocument();
    
    // Check that the correct elements are visible based on the content structure
    // PremiumFeatureNotice will be shown (which has "Premium Feature" text), but no UpgradePrompt modal
    expect(screen.getByText('Premium Feature:')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-challenge-completion-1')).not.toBeInTheDocument();
  });
}); 