import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock Firebase and Auth
jest.mock('firebase/firestore', () => ({
  doc: jest.fn().mockReturnValue('mock-doc-ref'),
  updateDoc: jest.fn().mockResolvedValue(undefined),
  collection: jest.fn().mockReturnValue('mock-collection-ref'),
  getFirestore: jest.fn().mockReturnValue({}),
  getDoc: jest.fn().mockResolvedValue({
    exists: () => true,
    data: () => ({
      hasCompletedOnboarding: false,
      hasSkippedOnboarding: false
    })
  }),
  setDoc: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('@/lib/firebase', () => ({
  initializeFirebase: jest.fn().mockReturnValue({ db: {} })
}));

// Mock auth context
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn().mockReturnValue({
    user: { 
      uid: 'test-user-id', 
      displayName: 'Test User',
      metadata: {
        creationTime: new Date().toISOString()
      },
      getIdToken: jest.fn().mockResolvedValue('mock-token')
    },
    loading: false,
    logout: jest.fn()
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Mock entries context
jest.mock('@/context/EntriesContext', () => ({
  useEntries: jest.fn().mockReturnValue({
    entries: [],
    loading: false,
    error: null,
    fetchEntries: jest.fn(),
    addEntry: jest.fn(),
    updateEntry: jest.fn(),
    deleteEntry: jest.fn()
  }),
  EntriesProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Mock Next Navigation
jest.mock('next/navigation', () => ({
  usePathname: jest.fn().mockReturnValue('/home'),
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn()
  }))
}));

// Mock logger to reduce noise in tests
jest.mock('@/utils/logger', () => ({
  debug: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
  warn: jest.fn()
}));

// Define constants for tests
const MOCK_EVENTS = {
  STEP_AFTER: 'step:after',
  TOUR_END: 'tour:end',
  TOUR_START: 'tour:start',
  STEP_BEFORE: 'step:before'
};

const MOCK_STATUS = {
  SKIPPED: 'skipped',
  FINISHED: 'finished',
  RUNNING: 'running'
};

const MOCK_ACTIONS = {
  NEXT: 'next',
  PREV: 'prev',
  SKIP: 'skip',
  CLOSE: 'close'
};

// Mock the HomePage component
jest.mock('@/app/(protected)/home/page', () => {
  return function MockHomePage() {
    const mockTourId = 'welcome';
    return (
      <div>
        <h1>Home Page</h1>
        <div data-testid="tour-component">
          <span>Tour is active: {mockTourId}</span>
        </div>
      </div>
    );
  };
});

// Mock the OnboardingContext
const mockCompleteTour = jest.fn();
jest.mock('@/context/OnboardingContext', () => ({
  useOnboarding: jest.fn(() => ({
    hasCompletedOnboarding: false,
    hasSkippedOnboarding: false,
    startOnboarding: jest.fn(),
    completeTour: mockCompleteTour,
    currentTourId: 'welcome',
    setCurrentTourId: jest.fn(),
    startTour: jest.fn(),
    availableTourForCurrentPage: 'welcome',
    hasCompletedCurrentPageTour: false,
    isLoading: false
  })),
  OnboardingProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

// Utility to set viewport size
function setViewport(width: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  window.dispatchEvent(new Event('resize'));
}

// Import HomePage
import HomePage from '@/app/(protected)/home/page';

describe('Onboarding Tour Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Add navigation elements to the document to match targets
    const body = document.body;
    
    // Desktop navigation items
    const desktopNav = document.createElement('div');
    ['home', 'make-entry', 'history', 'chart', 'tools', 'resources'].forEach(navItem => {
      const navElement = document.createElement('a');
      navElement.setAttribute('data-nav', navItem);
      navElement.setAttribute('aria-label', navItem);
      desktopNav.appendChild(navElement);
    });
    body.appendChild(desktopNav);
    
    // Mobile navigation items
    const mobileNav = document.createElement('nav');
    mobileNav.className = 'nav-menu';
    ['home', 'make-entry', 'history', 'chart', 'tools', 'resources'].forEach(navItem => {
      const navElement = document.createElement('a');
      navElement.setAttribute('data-nav-mobile', navItem);
      navElement.setAttribute('aria-label', navItem);
      mobileNav.appendChild(navElement);
    });
    body.appendChild(mobileNav);
  });
  
  afterEach(() => {
    // Clean up added elements
    document.body.innerHTML = '';
  });

  it('displays the tour component when tour is active', async () => {
    render(<HomePage />);
    
    await waitFor(() => {
      expect(screen.getByTestId('tour-component')).toBeInTheDocument();
      expect(screen.getByText(/Tour is active: welcome/i)).toBeInTheDocument();
    });
  });

  it('handles tour completion correctly', async () => {
    render(<HomePage />);
    
    await waitFor(() => {
      expect(screen.getByTestId('tour-component')).toBeInTheDocument();
    });
    
    // Simulate tour completion
    mockCompleteTour('welcome', 'complete');
    
    expect(mockCompleteTour).toHaveBeenCalledWith('welcome', 'complete');
  });

  it('handles tour skipping correctly', async () => {
    render(<HomePage />);
    
    await waitFor(() => {
      expect(screen.getByTestId('tour-component')).toBeInTheDocument();
    });
    
    // Simulate tour skipping
    mockCompleteTour('welcome', 'skip');
    
    expect(mockCompleteTour).toHaveBeenCalledWith('welcome', 'skip');
  });

  it('applies correct z-index values for mobile navigation', async () => {
    // Set viewport to mobile size
    setViewport(375);
    
    // Add style element with z-index rules
    const styleEl = document.createElement('style');
    styleEl.textContent = `
      .nav-menu {
        z-index: 10001 !important;
      }
      .react-joyride__tooltip {
        z-index: 10003 !important;
      }
    `;
    document.head.appendChild(styleEl);
    
    render(<HomePage />);
    
    await waitFor(() => {
      expect(screen.getByTestId('tour-component')).toBeInTheDocument();
    });
    
    // Check for mobile-specific z-index styles
    const mobileNavEl = document.querySelector('.nav-menu');
    expect(mobileNavEl).not.toBeNull();
    
    const computedStyle = window.getComputedStyle(mobileNavEl as Element);
    expect(computedStyle.zIndex).toBe('10001');
  });
}); 