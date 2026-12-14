import React from 'react';
import { render, screen, act, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import ChallengeCompletion from '@/components/lessons/ChallengeCompletion';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';

// Mock Firebase
jest.mock('@/lib/firebase', () => ({
  db: {
    collection: jest.fn(),
    doc: jest.fn(),
  }
}));

// Mock Firestore methods
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  collection: jest.fn(),
}));

// Mock Auth Context
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

// Mock CountdownTimer component
jest.mock('@/components/ui/CountdownTimer', () => {
  return function MockCountdownTimer({ onComplete }: { onComplete: () => void }) {
    return (
      <div data-testid="countdown-timer">
        <button data-testid="timer-complete-button" onClick={onComplete}>
          Complete Timer
        </button>
      </div>
    );
  };
});

describe('ChallengeCompletion Component', () => {
  const mockUser = {
    uid: 'test-user-123'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    (useAuth as jest.Mock).mockReturnValue({
      user: mockUser,
      isAuthInitialized: true
    });

    (doc as jest.Mock).mockReturnValue({});
  });

  it('shows "Challenge Completion" heading when timer is not active', async () => {
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        completions: []
      })
    });

    render(
      <ChallengeCompletion
        lessonId={1}
        showTimer={false}
      />
    );

    await waitFor(() => {
      // Look for heading first
      const heading = screen.getByRole('heading', { level: 3 });
      expect(heading).toHaveTextContent('Challenge Completion');
      
      // Also verify the button is present
      expect(screen.getByRole('button', { name: /mark challenge as complete/i })).toBeInTheDocument();
    });
  });

  it('shows timer when showTimer is true and not completed today', async () => {
    // Mock the data fetching to simulate 'not completed today' for lesson 1
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        completions: [] // Not completed today
      })
    });

    render(
      <ChallengeCompletion
        lessonId={1}
        showTimer={true}
        timerMinutes={10}
      />
    );

    // Wait for data to be fetched and timer to appear
    await waitFor(() => {
      expect(screen.getByTestId('countdown-timer')).toBeInTheDocument();
    });
  });

  it('does not show timer for lessons 3, 4, or 5', async () => {
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        completions: []
      })
    });

    // Lesson 3
    render(
      <ChallengeCompletion
        lessonId={3}
        showTimer={true}
      />
    );
    expect(screen.queryByTestId('countdown-timer')).not.toBeInTheDocument();

    // Lesson 4
    render(
      <ChallengeCompletion
        lessonId={4}
        showTimer={true}
      />
    );
    expect(screen.queryByTestId('countdown-timer')).not.toBeInTheDocument();

    // Lesson 5
    render(
      <ChallengeCompletion
        lessonId={5}
        showTimer={true}
      />
    );
    expect(screen.queryByTestId('countdown-timer')).not.toBeInTheDocument();
  });

  it('shows completion message when completed today', async () => {
    const today = new Date().toISOString().split('T')[0];
    
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        completions: [{
          completedAt: `${today}T10:00:00Z`,
          lessonId: '1',
          userId: 'test-user-123'
        }]
      })
    });

    render(
      <ChallengeCompletion
        lessonId={1}
        showTimer={true}
      />
    );

    await waitFor(() => {
      expect(screen.getAllByText(/1\/7 days completed/i)).toHaveLength(1);
    });
  });

  it('records completion in userChallenges collection', async () => {
    // Mock the data fetching to simulate 'not completed today' for lesson 2
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        completions: [] // Not completed today
      })
    });

    render(
      <ChallengeCompletion
        lessonId={2}
        showTimer={true}
        timerMinutes={20}
      />
    );

    // Wait for data to be fetched and timer to appear
    await waitFor(() => {
      expect(screen.getByTestId('countdown-timer')).toBeInTheDocument();
    });

    // Simulate timer completion
    fireEvent.click(screen.getByTestId('timer-complete-button'));

    // Wait for the completion to be recorded
    await waitFor(() => {
      expect(setDoc).toHaveBeenCalled();
    });
  });

  it('handles errors gracefully when fetching completion data', async () => {
    // Mock the data fetching to reject, triggering the error state
    (getDoc as jest.Mock).mockRejectedValue(new Error('Failed to fetch'));

    render(
      <ChallengeCompletion
        lessonId={1}
        showTimer={true}
        timerMinutes={10}
      />
    );

    // Wait for the error message to appear
    await waitFor(() => {
      expect(screen.getByText(/error loading data/i)).toBeInTheDocument();
      expect(screen.getByText(/try again/i)).toBeInTheDocument();
    });
  });

  it('updates completion state when prop changes', async () => {
    // First render without completion
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({ 
        completions: [
          { lessonId: '1', completedAt: new Date().toISOString(), userId: 'test-user-123' }
        ] 
      })
    });

    const { rerender } = render(
      <ChallengeCompletion
        lessonId={1}
        showTimer={false}  // Don't show timer initially
        isCompletedToday={false}
      />
    );

    // Rerender with isCompletedToday=true to force the completed state
    rerender(
      <ChallengeCompletion
        lessonId={1}
        showTimer={false}
        isCompletedToday={true}
      />
    );

    // Check that the completion message appears
    await waitFor(() => {
      // Find the completed challenge component which only appears when completed
      expect(screen.getByText("Great job! You've completed today's challenge.")).toBeInTheDocument();
    });
  });
}); 