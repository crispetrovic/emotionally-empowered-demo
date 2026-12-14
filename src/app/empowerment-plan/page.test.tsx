import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import EmpowermentPlanPage from './page';
import { useEntries } from '@/context/EntriesContext';
import { useAuth } from '@/context/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';

// Mock the next/navigation module
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock the contexts
jest.mock('@/context/EntriesContext', () => ({
  useEntries: jest.fn(),
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

// Mock fetch
global.fetch = jest.fn();

// 2024-06-10: Mock SuccessModal for robust test assertion, following pattern from positive affirmation test.
jest.mock('@/components/ui/SuccessModal', () => ({
  __esModule: true,
  default: ({ isOpen }: { isOpen: boolean }) => (
    isOpen ? <div data-testid="success-modal">Empowerment plan saved successfully!</div> : null
  )
}));

describe('EmpowermentPlanPage', () => {
  const mockRouter = {
    push: jest.fn(),
    back: jest.fn(),
  };

  const mockEntries = [
    {
      id: 'test-entry-id',
      emotion: 'Happy',
      timestamp: new Date().toISOString(),
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    (useEntries as jest.Mock).mockReturnValue({ entries: mockEntries });
    (useAuth as jest.Mock).mockReturnValue({ user: { uid: 'test-user-id' } });
    (doc as jest.Mock).mockReturnValue('mock-doc-ref');
    (updateDoc as jest.Mock).mockResolvedValue(undefined);
  });

  it('renders the empowerment plan form', () => {
    render(<EmpowermentPlanPage />);

    expect(screen.getByText('Create Your Empowerment Plan')).toBeInTheDocument();
    expect(screen.getByLabelText('What is your goal?')).toBeInTheDocument();
    expect(screen.getByLabelText('What are your strengths?')).toBeInTheDocument();
    expect(screen.getByLabelText('What challenges might you face?')).toBeInTheDocument();
    expect(screen.getByLabelText('What resources do you need?')).toBeInTheDocument();
    expect(screen.getByLabelText('When I feel happy, I will...')).toBeInTheDocument();
  });

  it('submits the form successfully', async () => {
    render(<EmpowermentPlanPage />);

    // Fill out the form
    fireEvent.change(screen.getByLabelText('What is your goal?'), {
      target: { value: 'Test goal' },
    });
    fireEvent.change(screen.getByLabelText('What are your strengths?'), {
      target: { value: 'Test strengths' },
    });
    fireEvent.change(screen.getByLabelText('What challenges might you face?'), {
      target: { value: 'Test challenges' },
    });
    fireEvent.change(screen.getByLabelText('What resources do you need?'), {
      target: { value: 'Test resources' },
    });
    fireEvent.change(screen.getByLabelText('When I feel happy, I will...'), {
      target: { value: 'Test action steps' },
    });

    // Submit the form
    const submitButton = screen.getByText('Save Plan');
    fireEvent.click(submitButton);

    // Assert Firestore update
    await waitFor(() => {
      expect(updateDoc).toHaveBeenCalledWith('mock-doc-ref', expect.objectContaining({
        empowermentPlan: expect.objectContaining({
          goal: 'Test goal',
          strengths: 'Test strengths',
          challenges: 'Test challenges',
          resources: 'Test resources',
          actionSteps: 'Test action steps',
          completedAt: expect.any(String)
        })
      }));
      // Assert SuccessModal appears
      expect(screen.getByTestId('success-modal')).toBeInTheDocument();
    }, { timeout: 10000 });

    // Advance timers and check redirect
    jest.advanceTimersByTime(3000);
    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/home');
    }, { timeout: 10000 });
  });

  it('handles API errors', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      json: async () => ({ message: 'Failed to update empowerment plan' }),
    });

    render(<EmpowermentPlanPage />);

    // Fill out and submit the form
    fireEvent.change(screen.getByLabelText('What is your goal?'), {
      target: { value: 'Test goal' },
    });
    fireEvent.change(screen.getByLabelText('What are your strengths?'), {
      target: { value: 'Test strengths' },
    });
    fireEvent.change(screen.getByLabelText('What challenges might you face?'), {
      target: { value: 'Test challenges' },
    });
    fireEvent.change(screen.getByLabelText('What resources do you need?'), {
      target: { value: 'Test resources' },
    });
    fireEvent.change(screen.getByLabelText('When I feel happy, I will...'), {
      target: { value: 'Test action steps' },
    });

    fireEvent.click(screen.getByText('Save Plan'));

    await waitFor(() => {
      expect(screen.getByText('Failed to update empowerment plan. Please try again.')).toBeInTheDocument();
    });
  });

  it('navigates back when cancel is clicked', () => {
    render(<EmpowermentPlanPage />);
    
    fireEvent.click(screen.getByText('Cancel'));
    expect(mockRouter.back).toHaveBeenCalled();
  });
}); 