import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConversationalEntry from '../ConversationalEntry';
import { useEmotions } from '@/hooks/useEmotions';
import { useAuth } from '@/context/AuthContext';

// Mock the hooks
jest.mock('@/hooks/useEmotions');
jest.mock('@/context/AuthContext');
jest.mock('@/components/ui/VoiceInput', () => {
  return function MockVoiceInput({ children, onTextUpdate }: { children: React.ReactNode, onTextUpdate: (text: string) => void }) {
    return (
      <div data-testid="mock-voice-input">
        {children}
        <button onClick={() => onTextUpdate('Test voice input')}>Simulate Voice Input</button>
      </div>
    );
  };
});

const mockEmotions = [
  { id: '1', name: 'HAPPY', displayName: 'Happy', color: '#4CAF50' },
  { id: '2', name: 'SAD', displayName: 'Sad', color: '#2196F3' },
  { id: '3', name: 'EMBARRASSED', displayName: 'Embarrassed', color: '#9C27B0' }
];

const mockUser = {
  displayName: 'Test User',
  // Add other user properties as needed
};

describe('ConversationalEntry', () => {
  const mockOnComplete = jest.fn();

  beforeEach(() => {
    // Mock the hooks' return values
    (useEmotions as jest.Mock).mockReturnValue({ emotions: mockEmotions });
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders the initial emotion selection step', () => {
    render(<ConversationalEntry onComplete={mockOnComplete} />);
    
    expect(screen.getByText('How are you feeling right now, Test?')).toBeInTheDocument();
    expect(screen.getByText('Happy')).toBeInTheDocument();
    expect(screen.getByText('Sad')).toBeInTheDocument();
    expect(screen.getByText('Embarrassed')).toBeInTheDocument();
  });

  it('applies emotion-embarrassed class specifically to the Embarrassed button', () => {
    render(<ConversationalEntry onComplete={mockOnComplete} />);
    
    // Get all emotion buttons
    const happyButton = screen.getByText('Happy');
    const sadButton = screen.getByText('Sad');
    const embarrassedButton = screen.getByText('Embarrassed');
    
    // Verify only the Embarrassed button has the special class
    expect(embarrassedButton).toHaveClass('emotion-embarrassed');
    expect(happyButton).not.toHaveClass('emotion-embarrassed');
    expect(sadButton).not.toHaveClass('emotion-embarrassed');
  });

  it('progresses through the conversation steps', async () => {
    render(<ConversationalEntry onComplete={mockOnComplete} />);

    // Select emotion
    fireEvent.click(screen.getByText('Happy'));
    await waitFor(() => {
      expect(screen.getByText('Where are you right now?')).toBeInTheDocument();
    });

    // Select location
    fireEvent.click(screen.getByText('Home'));
    await waitFor(() => {
      expect(screen.getByText("Would you like to tell me more about what's making you feel this way?")).toBeInTheDocument();
    });
  });

  it('handles voice input correctly', async () => {
    render(<ConversationalEntry onComplete={mockOnComplete} />);

    // Navigate to description step
    fireEvent.click(screen.getByText('Happy'));
    await waitFor(() => {
      expect(screen.getByText('Where are you right now?')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Home'));
    await waitFor(() => {
      expect(screen.getByText("Would you like to tell me more about what's making you feel this way?")).toBeInTheDocument();
    });

    // Test voice input
    const voiceButton = screen.getByText('Simulate Voice Input');
    fireEvent.click(voiceButton);

    // Verify the input was processed
    const input = screen.getByPlaceholderText('Describe your experience...');
    expect(input).toHaveValue('Test voice input');
  });

  it('handles text input correctly', async () => {
    render(<ConversationalEntry onComplete={mockOnComplete} />);

    // Navigate to description step
    fireEvent.click(screen.getByText('Happy'));
    await waitFor(() => {
      expect(screen.getByText('Where are you right now?')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Home'));
    await waitFor(() => {
      expect(screen.getByText("Would you like to tell me more about what's making you feel this way?")).toBeInTheDocument();
    });

    // Test text input
    const input = screen.getByPlaceholderText('Describe your experience...');
    fireEvent.change(input, { target: { value: 'Test description' } });
    fireEvent.click(screen.getByText('Continue'));

    await waitFor(() => {
      expect(screen.getByText('Thank you for sharing. What would you like to do with these feelings?')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('complete-log'));

    // Verify onComplete was called with the correct data
    expect(mockOnComplete).toHaveBeenCalledWith({
      emotion: 'HAPPY',
      location: 'home',
      description: 'Test description',
      action: 'log',
      summary: ''
    });
  });

  it('completes the conversation and calls onComplete', async () => {
    render(<ConversationalEntry onComplete={mockOnComplete} />);

    // Complete all steps
    fireEvent.click(screen.getByText('Happy'));
    await waitFor(() => {
      expect(screen.getByText('Where are you right now?')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Home'));
    await waitFor(() => {
      expect(screen.getByText("Would you like to tell me more about what's making you feel this way?")).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText('Describe your experience...');
    fireEvent.change(input, { target: { value: 'Test description' } });
    fireEvent.click(screen.getByText('Continue'));

    await waitFor(() => {
      expect(screen.getByText('Thank you for sharing. What would you like to do with these feelings?')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('complete-log'));

    // Verify onComplete was called with the correct data
    expect(mockOnComplete).toHaveBeenCalledWith({
      emotion: 'HAPPY',
      location: 'home',
      description: 'Test description',
      action: 'log',
      summary: ''
    });
  });

  it('sanitizes user input', async () => {
    render(<ConversationalEntry onComplete={mockOnComplete} />);

    // Navigate to description step
    fireEvent.click(screen.getByText('Happy'));
    await waitFor(() => {
      expect(screen.getByText('Where are you right now?')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Home'));
    await waitFor(() => {
      expect(screen.getByText("Would you like to tell me more about what's making you feel this way?")).toBeInTheDocument();
    });

    // Test input with potential XSS
    const input = screen.getByPlaceholderText('Describe your experience...');
    await userEvent.type(input, '<script>alert("xss")</script>');
    expect(input).toHaveValue('scriptalert("xss")/script');
  });
}); 