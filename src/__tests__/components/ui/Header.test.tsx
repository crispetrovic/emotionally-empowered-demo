import { render, screen } from '@testing-library/react';
import Header from '@/components/layout/Header';
import { useAuth } from '@/context/AuthContext';
import '@testing-library/jest-dom';

// Mock the auth context
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

// Mock next/image
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ priority, ...props }: any) => {
    return <img {...props} />;
  }
}));

describe('Header', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
    
    // Setup default auth mock
    (useAuth as jest.Mock).mockReturnValue({
      user: null
    });
  });

  it('renders the logo and app name', () => {
    render(<Header />);
    
    // Check for logo
    const logo = screen.getByAltText('Emotionally Empowered');
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveAttribute('src', '/images/ee-logo.svg');
    
    // Check for app name
    expect(screen.getByText('Emotionally Empowered')).toBeInTheDocument();
  });

  it('renders the settings link', () => {
    render(<Header />);
    
    const settingsLink = screen.getByRole('link', { name: '' });
    expect(settingsLink).toBeInTheDocument();
    expect(settingsLink).toHaveAttribute('href', '/settings');
  });

  it('does not display email even when user is logged in', () => {
    // Mock a logged-in user
    (useAuth as jest.Mock).mockReturnValue({
      user: { email: 'test@example.com' }
    });

    render(<Header />);
    
    // Verify email is not displayed
    expect(screen.queryByText('test@example.com')).not.toBeInTheDocument();
  });

  it('links to home page when logo is clicked', () => {
    render(<Header />);
    
    const homeLink = screen.getByRole('link', { name: /emotionally empowered/i });
    expect(homeLink).toBeInTheDocument();
    expect(homeLink).toHaveAttribute('href', '/home');
  });
}); 