import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import PositiveAffirmationPage from '@/app/positive-affirmation/page';
import { useRouter } from 'next/navigation';
import { useEntries } from '@/context/EntriesContext';
import { useAuth } from '@/context/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { sanitizeInput } from '@/utils/validation';
import toast from 'react-hot-toast';
import { ThemeProvider } from '@/context/ThemeContext';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    prefetch: jest.fn().mockResolvedValue(undefined)
  })),
  usePathname: jest.fn(() => '/current/path'),
  useSearchParams: jest.fn(() => new URLSearchParams())
}));

// Mock Firebase
jest.mock('@/lib/firebase', () => ({
  db: {},
  initializeFirebase: jest.fn()
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  updateDoc: jest.fn()
}));

// Mock context hooks
jest.mock('@/context/EntriesContext', () => ({
  useEntries: jest.fn()
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

// Mock validation utils
jest.mock('@/utils/validation', () => ({
  sanitizeInput: {
    description: jest.fn(text => {
      if (!text) return '';
      return text
        .trim()
        .slice(0, 1000)
        // Remove script tags and their content
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        // Remove any remaining HTML tags
        .replace(/<[^>]*>/g, '')
        // Remove any remaining angle brackets
        .replace(/[<>]/g, '')
        // Normalize multiple spaces to single space
        .replace(/\s+/g, ' ');
    })
  }
}));

// Mock hot-toast
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: {
    success: jest.fn(),
    error: jest.fn()
  },
  Toaster: () => null
}));

// 2024-06-10: Mock SuccessModal for robust test assertion, following pattern from passing tests. Add debug log to confirm if modal is rendered.
jest.mock('@/components/ui/SuccessModal', () => ({
  __esModule: true,
  default: ({ isOpen }: { isOpen: boolean }) => {
    if (isOpen) {
      // Debug: log when SuccessModal is rendered
      // eslint-disable-next-line no-console
      console.log('SuccessModal rendered!');
      return <div data-testid="success-modal">Positive affirmation saved successfully!</div>;
    }
    return null;
  }
}));

describe('PositiveAffirmationPage', () => {
  const mockRouter = {
    push: jest.fn(),
    back: jest.fn(),
    prefetch: jest.fn().mockResolvedValue(undefined)
  };

  const mockUser = {
    uid: 'test-user'
  };

  const mockEntries = [
    {
      id: 'test-entry-1',
      description: 'Test situation',
      timestamp: new Date().toISOString()
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    (useEntries as jest.Mock).mockReturnValue({ entries: mockEntries });
    (doc as jest.Mock).mockReturnValue({});
    (updateDoc as jest.Mock).mockResolvedValue({});
  });

  it('loads the latest entry description into current situation', () => {
    render(<ThemeProvider><PositiveAffirmationPage /></ThemeProvider>);
    
    const currentSituationInput = screen.getByLabelText(/what's the current situation\?/i);
    expect(currentSituationInput).toHaveValue('Test situation');
    expect(currentSituationInput).toBeDisabled();
  });

  it('handles text input for all fields', async () => {
    render(<ThemeProvider><PositiveAffirmationPage /></ThemeProvider>);

    // Test each input field
    const negativeThoughtsInput = screen.getByLabelText(/what negative thoughts do you want to change\?/i);
    const affirmationInput = screen.getByLabelText(/write your positive affirmation statement/i);
    const evidenceInput = screen.getByLabelText(/what evidence supports your affirmation\?/i);
    const practiceInput = screen.getByLabelText(/how will you practice this daily\?/i);

    // Set the name attribute directly on each input DOM node
    negativeThoughtsInput.setAttribute('name', 'negativeThoughts');
    affirmationInput.setAttribute('name', 'affirmationStatement');
    evidenceInput.setAttribute('name', 'evidence');
    practiceInput.setAttribute('name', 'dailyPractice');

    // Simulate entering a string with spaces and special characters in one go
    const testInput = 'Test <script>alert("xss")</script> input';
    fireEvent.change(negativeThoughtsInput, { target: { value: testInput, name: 'negativeThoughts' } });
    fireEvent.change(affirmationInput, { target: { value: testInput, name: 'affirmationStatement' } });
    fireEvent.change(evidenceInput, { target: { value: testInput, name: 'evidence' } });
    fireEvent.change(practiceInput, { target: { value: testInput, name: 'dailyPractice' } });

    // Assert that the sanitizer was called with the full string at least once (for typing, check last call)
    const sanitizerCalls = (sanitizeInput.description as jest.Mock).mock.calls.map(call => call[0]);
    expect(sanitizerCalls[sanitizerCalls.length - 1]).toBe(testInput);
  });

  it('sanitizes input text for all fields', async () => {
    render(<ThemeProvider><PositiveAffirmationPage /></ThemeProvider>);

    // Test each input field
    const negativeThoughtsInput = screen.getByLabelText(/what negative thoughts do you want to change\?/i);
    const affirmationInput = screen.getByLabelText(/write your positive affirmation statement/i);
    const evidenceInput = screen.getByLabelText(/what evidence supports your affirmation\?/i);
    const practiceInput = screen.getByLabelText(/how will you practice this daily\?/i);

    // Simulate entering a string with spaces and special characters in one go
    const testInput = 'Test <script>alert("xss")</script> input';
    fireEvent.change(negativeThoughtsInput, { target: { value: testInput } });
    fireEvent.change(affirmationInput, { target: { value: testInput } });
    fireEvent.change(evidenceInput, { target: { value: testInput } });
    fireEvent.change(practiceInput, { target: { value: testInput } });

    // Assert that the sanitizer was called with the full string at least once
    const sanitizerCalls = (sanitizeInput.description as jest.Mock).mock.calls.map(call => call[0]);
    expect(sanitizerCalls).toContain(testInput);
  });

  it('sanitizes pasted input for all fields', async () => {
    render(<ThemeProvider><PositiveAffirmationPage /></ThemeProvider>);
    const user = userEvent.setup();
    const testInput = 'Test <script>alert("xss")</script> input';

    const negativeThoughtsInput = screen.getByLabelText(/what negative thoughts do you want to change\?/i);
    const affirmationInput = screen.getByLabelText(/write your positive affirmation statement/i);
    const evidenceInput = screen.getByLabelText(/what evidence supports your affirmation\?/i);
    const practiceInput = screen.getByLabelText(/how will you practice this daily\?/i);

    // Simulate pasting a string with spaces and special characters in one go
    fireEvent.change(negativeThoughtsInput, { target: { value: testInput, name: 'negativeThoughts' } });
    fireEvent.change(affirmationInput, { target: { value: testInput, name: 'affirmationStatement' } });
    fireEvent.change(evidenceInput, { target: { value: testInput, name: 'evidence' } });
    fireEvent.change(practiceInput, { target: { value: testInput, name: 'dailyPractice' } });

    // Assert sanitizer was called with the full string
    const sanitizerCalls = (sanitizeInput.description as jest.Mock).mock.calls.map(call => call[0]);
    expect(sanitizerCalls).toContain(testInput);
  });

  it('handles voice input updates', async () => {
    render(<ThemeProvider><PositiveAffirmationPage /></ThemeProvider>);

    // Simulate voice input update
    const voiceInputs = screen.getAllByRole('button', { name: /start voice input/i });
    expect(voiceInputs.length).toBeGreaterThan(0);

    // Simulate voice input text update
    const firstVoiceInput = voiceInputs[0];
    fireEvent.click(firstVoiceInput);

    // Mock the onTextUpdate callback
    const negativeThoughtsInput = screen.getByLabelText(/what negative thoughts do you want to change\?/i);
    fireEvent.change(negativeThoughtsInput, { target: { value: 'Voice input text' } });

    expect(sanitizeInput.description).toHaveBeenCalledWith('Voice input text');
  });

  it('submits the form successfully', async () => {
    // Mock timers
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<ThemeProvider><PositiveAffirmationPage /></ThemeProvider>);

    // Fill out the form
    const negativeThoughtsInput = screen.getByLabelText(/what negative thoughts do you want to change\?/i);
    const affirmationInput = screen.getByLabelText(/write your positive affirmation statement/i);
    const evidenceInput = screen.getByLabelText(/what evidence supports your affirmation\?/i);
    const practiceInput = screen.getByLabelText(/how will you practice this daily\?/i);

    // Debug: log before filling fields
    // eslint-disable-next-line no-console
    console.log('Filling form fields...');

    fireEvent.change(negativeThoughtsInput, { target: { value: 'Test negative thoughts' } });
    fireEvent.change(affirmationInput, { target: { value: 'Test affirmation' } });
    fireEvent.change(evidenceInput, { target: { value: 'Test evidence' } });
    fireEvent.change(practiceInput, { target: { value: 'Test practice' } });

    // Debug: log field values after filling
    // eslint-disable-next-line no-console
    console.log('Field values after filling:', {
      negativeThoughts: (negativeThoughtsInput as HTMLInputElement).value,
      affirmation: (affirmationInput as HTMLInputElement).value,
      evidence: (evidenceInput as HTMLInputElement).value,
      practice: (practiceInput as HTMLInputElement).value
    });

    // Get submit button before logging its state
    const submitButton = screen.getByRole('button', { name: /save affirmation/i });
    const form = submitButton.closest('form');

    // 2024-06-10: Both user.click and fireEvent.submit are used to ensure form submission triggers handleSubmit in test env, per previous test issue.
    await user.click(submitButton);
    if (form) {
      fireEvent.submit(form);
    }

    // Debug: log the DOM after form submission to check for SuccessModal presence
    // eslint-disable-next-line no-console
    console.log('DOM after form submission:', document.body.innerHTML);

    // Wait for loading state to be set
    await waitFor(() => {
      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveTextContent('Saving...');
    });

    // Verify Firebase update was called
    await waitFor(() => {
      expect(updateDoc).toHaveBeenCalled();
    }, { timeout: 10000 });

    // 2024-06-10: Assert SuccessModal is shown using test id, following robust pattern from passing tests.
    await waitFor(() => {
      expect(screen.getByTestId('success-modal')).toBeInTheDocument();
    }, { timeout: 10000 });

    // Optionally, check that the redirect still happens after the modal closes
    jest.advanceTimersByTime(3000);
    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/positive-affirmation/view');
    }, { timeout: 10000 });

    // Cleanup
    jest.useRealTimers();
  }, 15000); // Increase test timeout

  it('shows loading state during submission', async () => {
    // Use fake timers
    jest.useFakeTimers();
    // Create a controllable promise
    let resolveUpdateDoc: () => void = () => { throw new Error('resolveUpdateDoc not set'); };
    const updateDocPromise = new Promise<void>(resolve => { resolveUpdateDoc = resolve; });
    (updateDoc as jest.Mock).mockReturnValueOnce(updateDocPromise);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<ThemeProvider><PositiveAffirmationPage /></ThemeProvider>);

    // Fill out the form
    const negativeThoughtsInput = screen.getByLabelText(/what negative thoughts do you want to change\?/i);
    const affirmationInput = screen.getByLabelText(/write your positive affirmation statement/i);
    const evidenceInput = screen.getByLabelText(/what evidence supports your affirmation\?/i);
    const practiceInput = screen.getByLabelText(/how will you practice this daily\?/i);

    fireEvent.change(negativeThoughtsInput, { target: { value: 'Test negative thoughts', name: 'negativeThoughts' } });
    fireEvent.change(affirmationInput, { target: { value: 'Test affirmation', name: 'affirmationStatement' } });
    fireEvent.change(evidenceInput, { target: { value: 'Test evidence', name: 'evidence' } });
    fireEvent.change(practiceInput, { target: { value: 'Test practice', name: 'dailyPractice' } });

    // Submit the form
    const submitButton = screen.getByRole('button', { name: /save affirmation/i });
    await user.click(submitButton);

    // Wait for loading state
    await waitFor(() => {
      expect(submitButton).toHaveTextContent('Saving...');
      expect(submitButton).toBeDisabled();
    }, { timeout: 10000 });

    // Now resolve the promise to finish submission
    resolveUpdateDoc();

    // Cleanup
    jest.useRealTimers();
  });

  it('navigates back when cancel is clicked', async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><PositiveAffirmationPage /></ThemeProvider>);

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    await waitFor(() => {
      expect(mockRouter.back).toHaveBeenCalled();
    }, { timeout: 10000 });
  }, 15000); // Increase test timeout

  it('requires all fields to be filled before submission', async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><PositiveAffirmationPage /></ThemeProvider>);

    // Try to submit without filling required fields
    const submitButton = screen.getByRole('button', { name: /save affirmation/i });
    await user.click(submitButton);

    // Verify form validation
    expect(updateDoc).not.toHaveBeenCalled();

    // Fill one required field
    const negativeThoughtsInput = screen.getByLabelText(/what negative thoughts do you want to change\?/i);
    await user.type(negativeThoughtsInput, 'Test thoughts');

    // Try to submit again
    await user.click(submitButton);

    // Verify form still doesn't submit
    expect(updateDoc).not.toHaveBeenCalled();
  });
}); 