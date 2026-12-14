import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useAuth } from '@/context/AuthContext';
import GoodVibes from '@/app/resources/good-vibes/page';
import { useRouter } from 'next/navigation';

// Mock the dependencies
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

jest.mock('@/components/VibeSetModal', () => {
  return function MockVibeSetModal({ isOpen, onClose, vibe }: { isOpen: boolean; onClose: () => void; vibe: string }) {
    if (!isOpen) return null;
    return (
      <div data-testid="mock-vibe-modal">
        <p>{vibe}</p>
        <button onClick={onClose}>Close</button>
      </div>
    );
  };
});

const mockVibes = [
  { id: '1', message: 'You are valuable' },
  { id: '2', message: 'You are amazing' },
  { id: '3', message: 'You are capable' }
];

describe('GoodVibes Page', () => {
  const mockRouter = {
    push: jest.fn()
  };

  beforeEach(() => {
    global.fetch = jest.fn();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    mockRouter.push.mockClear();
  });

  it('should show loading state when auth is loading', () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: true
    });

    render(<GoodVibes />);
    expect(screen.getByTestId('loading-heart')).toBeInTheDocument();
  });

  it('should show sign in message when user is not authenticated', () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: false
    });

    render(<GoodVibes />);
    expect(screen.getByText('Please sign in to view good vibes')).toBeInTheDocument();
  });

  it('should fetch and display vibes for authenticated user', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'test-user', getIdToken: jest.fn().mockResolvedValue('mock-token') },
      loading: false
    });

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ vibes: mockVibes })
    });

    render(<GoodVibes />);

    await waitFor(() => {
      expect(screen.getByText(mockVibes[0].message)).toBeInTheDocument();
    });

    expect(screen.getByText('Tap to set as your vibe')).toBeInTheDocument();
  });

  it('should handle navigation between vibes', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'test-user', getIdToken: jest.fn().mockResolvedValue('mock-token') },
      loading: false
    });

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ vibes: mockVibes })
    });

    render(<GoodVibes />);

    await waitFor(() => {
      expect(screen.getByText(mockVibes[0].message)).toBeInTheDocument();
    });

    // Click next button
    const nextButton = screen.getByText('Next');
    fireEvent.click(nextButton);
    expect(screen.getByText(mockVibes[1].message)).toBeInTheDocument();

    // Click previous button
    const prevButton = screen.getByText('Previous');
    fireEvent.click(prevButton);
    expect(screen.getByText(mockVibes[0].message)).toBeInTheDocument();
  });

  it('should handle vibe selection and show modal', async () => {
    const mockUser = {
      uid: 'test-user',
      getIdToken: jest.fn().mockResolvedValue('mock-token')
    };

    (useAuth as jest.Mock).mockReturnValue({
      user: mockUser,
      loading: false
    });

    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ vibes: mockVibes })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

    render(<GoodVibes />);

    await waitFor(() => {
      expect(screen.getByText(mockVibes[0].message)).toBeInTheDocument();
    });

    // Click on the vibe to select it
    const vibeElement = screen.getByText(mockVibes[0].message);
    fireEvent.click(vibeElement);

    // Verify modal is shown
    await waitFor(() => {
      expect(screen.getByTestId('mock-vibe-modal')).toBeInTheDocument();
    });

    // Close modal and verify navigation
    const closeButton = screen.getByText('Close');
    fireEvent.click(closeButton);
    expect(mockRouter.push).toHaveBeenCalledWith('/home');
  });

  it('should handle API error gracefully', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: 'test-user', getIdToken: jest.fn().mockResolvedValue('mock-token') },
      loading: false
    });

    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('API Error'));

    render(<GoodVibes />);

    await waitFor(() => {
      expect(screen.getByText(/Error: API Error/)).toBeInTheDocument();
    });

    const tryAgainButton = screen.getByText('Try Again');
    expect(tryAgainButton).toBeInTheDocument();
  });
}); 