import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import HomePage from '@/app/(protected)/home/page';
import { useAuth } from '@/context/AuthContext';
import { useOnboarding } from '@/context/OnboardingContext';
import { TOUR_IDS } from '@/components/onboarding/tours';
import { useRouter } from 'next/navigation';

// Set up test environment
const mockRequest = {
  headers: new Map(),
  json: async () => ({}),
};

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    replace: jest.fn(),
    push: jest.fn()
  }))
}));

// Mock auth context
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

// Mock onboarding context
jest.mock('@/context/OnboardingContext', () => ({
  useOnboarding: jest.fn()
}));

// Mock fetch
global.fetch = jest.fn(() => Promise.resolve({
  ok: true,
  json: () => Promise.resolve({ userData: {} })
})) as jest.Mock;

// Mock the Layout component
jest.mock('@/components/layout/Layout', () => {
  return function MockLayout({ children, title }: { children: React.ReactNode; title: string }) {
    return (
      <div data-testid="mock-layout">
        <h1 data-testid="layout-title">{title}</h1>
        {children}
      </div>
    );
  };
});

// Mock the CurrentVibe component
jest.mock('@/components/CurrentVibe', () => {
  return function MockCurrentVibe({ userData }: { userData: { currentVibe?: string } | null }) {
    return <div data-testid="mock-current-vibe">Current Vibe: {userData?.currentVibe || 'No vibe set'}</div>;
  };
});

// Mock the EmotionJourney component
jest.mock('@/components/home/EmotionJourney', () => {
  return function MockEmotionJourney() {
    return <div data-testid="mock-emotion-journey">Emotion Journey</div>;
  };
});

// Mock the ActivityCalendar component
jest.mock('@/components/home/ActivityCalendar', () => {
  return function MockActivityCalendar() {
    return <div data-testid="mock-activity-calendar">Activity Calendar</div>;
  };
});

// Mock the Badges component
jest.mock('@/components/home/Badges', () => {
  return function MockBadges() {
    return <div data-testid="mock-badges" className="badges-section">Badges</div>;
  };
});

// Mock the Tour component
jest.mock('@/components/onboarding/Tour', () => ({
  Tour: function MockTour({ 
    steps, 
    run, 
    continuous, 
    showSkipButton, 
    tourId 
  }: { 
    steps: unknown[]; 
    run: boolean; 
    continuous: boolean; 
    showSkipButton: boolean; 
    tourId: string;
  }) {
    return <div data-testid="mock-tour">Tour</div>;
  }
}));

// Mock the SignInPrompt component
jest.mock('@/components/auth/SignInPrompt', () => {
  return function MockSignInPrompt() {
    return <div data-testid="mock-sign-in-prompt">Please sign in</div>;
  };
});

// Mock the LoadingHeart component
jest.mock('@/components/ui/LoadingHeart', () => {
  return function MockLoadingHeart() {
    return <div data-testid="mock-loading-heart">Loading...</div>;
  };
});

describe('HomePage', () => {
  const mockRouter = {
    replace: jest.fn(),
    push: jest.fn()
  };
  
  // Mock logout function
  const mockLogout = jest.fn().mockImplementation(() => Promise.resolve());
  const mockGetAuthToken = jest.fn().mockImplementation(() => Promise.resolve('fake-token'));

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Set up router mock
    (useRouter as jest.Mock).mockReturnValue(mockRouter);

    // Mock default auth state with proper logout function and getAuthToken
    (useAuth as jest.Mock).mockReturnValue({
      user: { 
        displayName: 'Test User',
        getIdToken: () => Promise.resolve('fake-token'),
        uid: 'test-uid',
        email: 'test@example.com'
      },
      loading: false,
      logout: mockLogout,
      getAuthToken: mockGetAuthToken
    });

    // Mock successful fetch for session verification
    (global.fetch as jest.Mock).mockImplementation(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ isAuthenticated: true })
      })
    );

    // Mock default onboarding state
    (useOnboarding as jest.Mock).mockReturnValue({
      currentTourId: null,
      startTour: jest.fn(),
      completeTour: jest.fn(),
      hasCompletedOnboarding: true,
      hasCompletedCurrentPageTour: true,
      isLoading: false,
      hasSkippedOnboarding: false
    });
  });

  it('redirects to sign in page when no user is authenticated', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: false,
      logout: mockLogout,
      getAuthToken: mockGetAuthToken
    });

    render(<HomePage />);
    
    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith('/signin');
    });
  });

  it('renders all major sections when user is authenticated', async () => {
    render(<HomePage />);
    
    await waitFor(() => {
      expect(screen.getByTestId('mock-current-vibe')).toBeInTheDocument();
      expect(screen.getByTestId('mock-emotion-journey')).toBeInTheDocument();
      expect(screen.getByTestId('mock-badges')).toBeInTheDocument();
    });
  });

  it('does not show tour for returning users', async () => {
    render(<HomePage />);
    
    await waitFor(() => {
      expect(screen.queryByTestId('mock-tour')).not.toBeInTheDocument();
    });
  });

  it('starts onboarding tour for new users', async () => {
    const mockStartTour = jest.fn();

    (useOnboarding as jest.Mock).mockReturnValue({
      currentTourId: null,
      startTour: mockStartTour,
      completeTour: jest.fn(),
      hasCompletedOnboarding: false,
      hasCompletedCurrentPageTour: false,
      isLoading: false,
      hasSkippedOnboarding: false
    });

    render(<HomePage />);

    await waitFor(() => {
      expect(mockStartTour).toHaveBeenCalledWith(TOUR_IDS.WELCOME);
    });

    // Update mock to simulate tour started
    (useOnboarding as jest.Mock).mockReturnValue({
      currentTourId: TOUR_IDS.WELCOME,
      startTour: mockStartTour,
      completeTour: jest.fn(),
      hasCompletedOnboarding: false,
      hasCompletedCurrentPageTour: false,
      isLoading: false,
      hasSkippedOnboarding: false
    });

    // Re-render to trigger update
    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-tour')).toBeInTheDocument();
    });
  });
}); 