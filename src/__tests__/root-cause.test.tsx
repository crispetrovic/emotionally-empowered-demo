import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock modules before imports
jest.mock('react-hot-toast', () => ({
  error: jest.fn(),
  success: jest.fn(),
  // Add a default export to ensure it works when imported as default
  __esModule: true,
  default: {
    error: jest.fn(),
    success: jest.fn()
  }
}));

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn().mockReturnValue('/root-cause-analysis')
}));

jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn(),
  updateDoc: jest.fn(),
  // [2025-06-22] Added enableIndexedDbPersistence to fix test failure
  enableIndexedDbPersistence: jest.fn(() => Promise.resolve()),
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn().mockReturnValue({
    user: { uid: 'test-user-id', displayName: 'Test User' },
    loading: false
  })
}));

jest.mock('@/context/EntriesContext', () => ({
  useEntries: jest.fn()
}));

jest.mock('@/components/ui/VoiceInput', () => ({
  __esModule: true,
  default: ({ children, onTextUpdate, value, isMultiline }: { 
    children: React.ReactNode, 
    onTextUpdate: (text: string) => void, 
    value: string, 
    isMultiline?: boolean 
  }) => <div data-testid="voice-input">{children}</div>
}));

// Mock Layout component to avoid rendering issues with ThemeContext
jest.mock('@/components/layout/Layout', () => ({ 
  __esModule: true, 
  default: ({ children, title }: { children: React.ReactNode; title: string }) => (
    <div data-testid="mock-layout">
      <h1>{title}</h1>
      {children}
    </div>
  )
}));

// Mock button component
jest.mock('@/components/ui/Button', () => ({
  __esModule: true,
  default: ({ children, onClick, type, variant, fullWidth, disabled }: { 
    children: React.ReactNode, 
    onClick?: () => void, 
    type?: "button" | "submit" | "reset", 
    variant?: string, 
    fullWidth?: boolean,
    disabled?: boolean
  }) => (
    <button 
      data-testid={`button-${variant || 'primary'}`} 
      onClick={onClick} 
      type={type || 'button'}
      disabled={disabled}
    >
      {children}
    </button>
  )
}));

// Mock Input component
jest.mock('@/components/ui/Input', () => ({
  __esModule: true,
  default: ({ 
    label, 
    name, 
    value, 
    onChange, 
    multiline, 
    rows, 
    required, 
    placeholder,
    disabled
  }: {
    label: string,
    name: string,
    value: string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void,
    multiline?: boolean,
    rows?: number,
    required?: boolean,
    placeholder?: string,
    disabled?: boolean
  }) => (
    <div>
      <label htmlFor={name}>{label}</label>
      {multiline ? (
        <textarea
          id={name}
          name={name}
          value={value}
          onChange={onChange}
          rows={rows}
          required={required}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={label}
        />
      ) : (
        <input
          id={name}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={label}
        />
      )}
    </div>
  )
}));

// Mock SuccessModal for robust test assertion, following pattern from positive affirmation test
jest.mock('@/components/ui/SuccessModal', () => ({
  __esModule: true,
  default: ({ isOpen, onClose }: { isOpen: boolean; onClose?: () => void }) => (
    isOpen ? <div data-testid="success-modal">Root cause analysis saved successfully!</div> : null
  )
}));

// Jest setup for timers
jest.useFakeTimers();

// Now import components and modules
import RootCauseAnalysisPage from '@/app/root-cause-analysis/page';
import { useRouter } from 'next/navigation';
import { useEntries } from '@/context/EntriesContext';
import { doc, updateDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';

describe('Root Cause Analysis Page', () => {
  // Set up mocks
  const mockRouter = {
    push: jest.fn(),
    back: jest.fn(),
    refresh: jest.fn(),
  };

  const testEntry = {
    id: 'test-entry-id',
    emotion: 'ANGRY',
    description: 'I got into an argument with a coworker',
    location: 'work',
    timestamp: new Date().toISOString(),
    action: 'root-cause',
    rootCauseAnalysis: null
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Set up router mock
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    
    // Set up entries mock
    (useEntries as jest.Mock).mockReturnValue({
      entries: [testEntry],
      loading: false,
      error: null,
      refreshEntries: jest.fn()
    });
    
    // Reset Firestore mocks
    (doc as jest.Mock).mockReturnValue('mock-doc-ref');
    (updateDoc as jest.Mock).mockResolvedValue(undefined);

    // Reset toast mocks
    (toast.error as jest.Mock).mockImplementation(() => {});
    (toast.success as jest.Mock).mockImplementation(() => {});
  });

  it('renders the root cause analysis form', () => {
    render(<RootCauseAnalysisPage />);
    
    expect(screen.getByTestId('mock-layout')).toBeInTheDocument();
    expect(screen.getByLabelText('Describe the situation *')).toBeInTheDocument();
    expect(screen.getByLabelText('What were your thoughts? *')).toBeInTheDocument();
    expect(screen.getByLabelText('How did you behave? *')).toBeInTheDocument();
    expect(screen.getByLabelText('Why do you think you felt how you did? *')).toBeInTheDocument();
    expect(screen.getByLabelText('Why did what happen cause you to feel that way? *')).toBeInTheDocument();
    expect(screen.getByLabelText('Why was this impactful for you? *')).toBeInTheDocument();
    expect(screen.getByLabelText('Why do you think that is? *')).toBeInTheDocument();
    expect(screen.getByLabelText('What do you think is the root cause? *')).toBeInTheDocument();
    expect(screen.getByLabelText('What do you think is the root cause, and why? *')).toBeInTheDocument();
    expect(screen.getByText('Save Analysis')).toBeInTheDocument();
  });

  it('pre-fills the situation field with the entry description', () => {
    render(<RootCauseAnalysisPage />);
    
    const situationField = screen.getByLabelText('Describe the situation *') as HTMLInputElement;
    expect(situationField.value).toBe('I got into an argument with a coworker');
    expect(situationField).toBeDisabled();
  });

  it('validates all fields are required', async () => {
    render(<RootCauseAnalysisPage />);
    
    // The form has HTML5 validation, which will be tested by checking that fields are required
    // Test the required fields are marked as required
    const requiredFields = [
      screen.getByLabelText('What were your thoughts? *'),
      screen.getByLabelText('How did you behave? *'),
      screen.getByLabelText('Why do you think you felt how you did? *'),
      screen.getByLabelText('Why did what happen cause you to feel that way? *'),
      screen.getByLabelText('Why was this impactful for you? *'),
      screen.getByLabelText('Why do you think that is? *'),
      screen.getByLabelText('What do you think is the root cause? *'),
      screen.getByLabelText('What do you think is the root cause, and why? *')
    ];
    
    requiredFields.forEach(field => {
      expect(field).toHaveAttribute('required');
    });
    
    // Verify the Save button has type submit for form submission
    const submitButton = screen.getByText('Save Analysis');
    expect(submitButton).toHaveAttribute('type', 'submit');
  });

  it('successfully submits the form and redirects to view page', async () => {
    // Setup doc and updateDoc mocks
    (doc as jest.Mock).mockReturnValue('mock-doc-ref');
    (updateDoc as jest.Mock).mockResolvedValue(undefined);
    
    render(<RootCauseAnalysisPage />);
    
    // Fill in all required fields
    fireEvent.change(screen.getByLabelText('What were your thoughts? *'), {
      target: { value: 'I thought they were being unreasonable' }
    });
    fireEvent.change(screen.getByLabelText('How did you behave? *'), {
      target: { value: 'I raised my voice and walked away' }
    });
    fireEvent.change(screen.getByLabelText('Why do you think you felt how you did? *'), {
      target: { value: 'I felt disrespected and angry' }
    });
    fireEvent.change(screen.getByLabelText('Why did what happen cause you to feel that way? *'), {
      target: { value: 'Because they dismissed my concerns' }
    });
    fireEvent.change(screen.getByLabelText('Why was this impactful for you? *'), {
      target: { value: 'It reminded me of past experiences' }
    });
    fireEvent.change(screen.getByLabelText('Why do you think that is? *'), {
      target: { value: 'I have a history of being ignored' }
    });
    fireEvent.change(screen.getByLabelText('What do you think is the root cause? *'), {
      target: { value: 'I have trouble with conflict and setting boundaries' }
    });
    fireEvent.change(screen.getByLabelText('What do you think is the root cause, and why? *'), {
      target: { value: 'I need to work on my communication skills and self-advocacy' }
    });
    
    // Submit the form
    const saveButton = screen.getByText('Save Analysis');
    fireEvent.click(saveButton);
    
    // Assert Firestore update and SuccessModal appearance
    await waitFor(() => {
      expect(doc).toHaveBeenCalled();
      expect(updateDoc).toHaveBeenCalledWith('mock-doc-ref', expect.objectContaining({
        rootCauseAnalysis: expect.objectContaining({
          situation: 'I got into an argument with a coworker',
          thoughts: 'I thought they were being unreasonable',
          emotions: 'I felt disrespected and angry',
          behavior: 'I raised my voice and walked away',
          rootCause: 'I have trouble with conflict and setting boundaries',
          completedAt: expect.any(String)
        })
      }));
      expect(screen.getByTestId('success-modal')).toBeInTheDocument();
    }, { timeout: 10000 });
    
    // Advance timers and check redirect
    jest.advanceTimersByTime(3000);
    
    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/root-cause-analysis/view');
    }, { timeout: 10000 });
  });

  it('handles errors during form submission', async () => {
    const mockError = new Error('Database error');
    (updateDoc as jest.Mock).mockRejectedValueOnce(mockError);
    
    render(<RootCauseAnalysisPage />);
    
    // Fill in all required fields
    fireEvent.change(screen.getByLabelText('What were your thoughts? *'), {
      target: { value: 'Test thoughts' }
    });
    fireEvent.change(screen.getByLabelText('How did you behave? *'), {
      target: { value: 'Test behavior' }
    });
    fireEvent.change(screen.getByLabelText('Why do you think you felt how you did? *'), {
      target: { value: 'Test emotions' }
    });
    fireEvent.change(screen.getByLabelText('Why did what happen cause you to feel that way? *'), {
      target: { value: 'Test why felt' }
    });
    fireEvent.change(screen.getByLabelText('Why was this impactful for you? *'), {
      target: { value: 'Test why impactful' }
    });
    fireEvent.change(screen.getByLabelText('Why do you think that is? *'), {
      target: { value: 'Test why think' }
    });
    fireEvent.change(screen.getByLabelText('What do you think is the root cause? *'), {
      target: { value: 'Test root cause' }
    });
    fireEvent.change(screen.getByLabelText('What do you think is the root cause, and why? *'), {
      target: { value: 'Test final root cause' }
    });
    
    // Submit the form
    const saveButton = screen.getByText('Save Analysis');
    fireEvent.click(saveButton);
    
    // Verify error handling
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to save analysis. Please try again.');
      // Ensure SuccessModal is not shown on error
      expect(screen.queryByTestId('success-modal')).not.toBeInTheDocument();
    }, { timeout: 10000 });
  });

  it('navigates back when cancel button is clicked', () => {
    render(<RootCauseAnalysisPage />);
    
    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);
    
    expect(mockRouter.back).toHaveBeenCalled();
  });
}); 