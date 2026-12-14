import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useRouter } from 'next/navigation';
import UpgradePrompt from '@/components/subscription/UpgradePrompt';

// Mock fetch at the very top to ensure it is always in place
global.fetch = jest.fn();

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
  }))
}));

// Mock Button component for cleaner tests
jest.mock('@/components/ui/Button', () => {
  return {
    __esModule: true,
    default: ({ 
      children, 
      onClick, 
      loading, 
      className 
    }: { 
      children: React.ReactNode, 
      onClick?: () => void, 
      loading?: boolean,
      className?: string
    }) => (
      <button 
        onClick={onClick} 
        disabled={loading} 
        data-testid={`button-${children?.toString().toLowerCase().replace(/\s+/g, '-')}`}
        className={className}
      >
        {loading ? 'Loading...' : children}
      </button>
    )
  };
});

// Mock Card component for cleaner tests
jest.mock('@/components/ui/Card', () => {
  return {
    __esModule: true,
    default: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="card">{children}</div>
    )
  };
});

// Mock window.location
const originalLocation = window.location;
let locationMock: Partial<Location>;

beforeAll(() => {
  // Setup window.location mock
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

// Mock @/lib/firebase
jest.mock('@/lib/firebase', () => ({
  auth: {
    onAuthStateChanged: jest.fn((cb) => {
      cb({ getIdToken: jest.fn().mockResolvedValue('mock-token') });
      return jest.fn(); // unsubscribe function
    }),
  },
}));

// Mock @/hooks/useAuth to always return a user
jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { getIdToken: jest.fn().mockResolvedValue('mock-token') },
    loading: false,
    signOut: jest.fn(),
  }),
}));

describe('UpgradePrompt Component', () => {
  const mockOnClose = jest.fn();
  const mockRouter = {
    push: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    locationMock.href = '';
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    
    // Mock fetch to return a successful checkout session
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        url: 'https://checkout.stripe.test/session'
      })
    });
  });

  it('renders correctly with all subscription details', () => {
    render(<UpgradePrompt onClose={mockOnClose} />);
    
    // Verify title and main message
    expect(screen.getByText('Upgrade to Premium')).toBeInTheDocument();
    expect(screen.getByText("You've reached the limit of 5 entries on the free plan.")).toBeInTheDocument();
    
    // Verify price
    expect(screen.getByText('$12.99/month')).toBeInTheDocument();
    
    // Verify features list
    expect(screen.getByText('Unlimited journal entries')).toBeInTheDocument();
    expect(screen.getByText('Access to all features')).toBeInTheDocument();
    expect(screen.getByText(/Invest in yourself/)).toBeInTheDocument();
    
    // Verify buttons are present
    expect(screen.getByText('Upgrade Now')).toBeInTheDocument();
    expect(screen.getByText('Maybe Later')).toBeInTheDocument();
  });

  it('navigates to home page when "Maybe Later" is clicked', async () => {
    render(<UpgradePrompt onClose={mockOnClose} />);
    
    // Click the Maybe Later button using text content
    fireEvent.click(screen.getByText('Maybe Later'));
    
    // Verify it calls onClose
    expect(mockOnClose).toHaveBeenCalledTimes(1);
    
    // Verify it navigates to home
    await waitFor(() => {
      expect(locationMock.href).toContain('/home');
    });
  });

  it('initiates checkout when "Upgrade Now" is clicked', async () => {
    render(<UpgradePrompt onClose={mockOnClose} />);
    
    // Click the Upgrade Now button
    fireEvent.click(screen.getByText('Upgrade Now'));
    
    // Wait for the API call to be made
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/stripe/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer mock-token'
        },
      });
    });
    
    // Verify it redirects to the checkout URL
    await waitFor(() => {
      expect(locationMock.href).toBe('https://checkout.stripe.test/session');
    });
  });

  it('shows loading state during checkout', async () => {
    // Mock a slow API response
    (global.fetch as jest.Mock).mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({
        ok: true,
        json: () => Promise.resolve({ url: 'https://checkout.stripe.test/session' })
      }), 100))
    );
    
    render(<UpgradePrompt onClose={mockOnClose} />);
    
    // Click the Upgrade Now button
    fireEvent.click(screen.getByText('Upgrade Now'));
    
    // Verify loading state
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    
    // Wait for the API call to complete
    await waitFor(() => {
      expect(locationMock.href).toBe('https://checkout.stripe.test/session');
    });
  });

  it('shows error message if checkout fails', async () => {
    // Mock a failed API response
    (global.fetch as jest.Mock).mockRejectedValue(new Error('API error'));
    
    render(<UpgradePrompt onClose={mockOnClose} />);
    
    // Click the Upgrade Now button
    fireEvent.click(screen.getByText('Upgrade Now'));
    
    // Wait for the API call to fail
    await waitFor(() => {
      expect(screen.getByText('Failed to start checkout process. Please try again.')).toBeInTheDocument();
    });
    
    // Verify it doesn't redirect
    expect(locationMock.href).toBe('');
  });
}); 