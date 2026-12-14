import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAuth } from '@/context/AuthContext';
import SignUpPage from '@/app/(auth)/signup/page';
import { useRouter } from 'next/navigation';
import userEvent from '@testing-library/user-event';

// Mock the next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}));

// Mock the Firebase auth context
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

// Mock react-icons/fa
jest.mock('react-icons/fa', () => ({
  FaEye: () => <span data-testid="eye-icon" />,
  FaEyeSlash: () => <span data-testid="eye-slash-icon" />
}));

// Mock zxcvbn password strength checker
jest.mock('zxcvbn', () => {
  return jest.fn().mockImplementation((password) => {
    // Simple mock implementation based on password length
    const score = password.length > 8 ? 4 : password.length > 6 ? 3 : password.length > 4 ? 2 : 1;
    return {
      score,
      feedback: {
        warning: score < 3 ? 'Password is too weak' : '',
        suggestions: score < 3 ? ['Make it longer'] : []
      }
    };
  });
});

describe('Sign Up Page', () => {
  const mockRouter = {
    push: jest.fn()
  };

  beforeEach(() => {
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    jest.clearAllMocks();
  });

  it('should render sign up form', () => {
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: jest.fn(),
      createUserWithEmailAndPassword: jest.fn()
    });

    render(<SignUpPage />);
    
    expect(screen.getByText('Become Emotionally Empowered')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('First Name')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Last Name')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
    expect(screen.getByText('Sign Up')).toBeInTheDocument();
    expect(screen.getByText('Sign up with Google')).toBeInTheDocument();
  });

  it('should call signInWithGoogle when Google button is clicked', async () => {
    const mockGoogleSignIn = jest.fn();
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: mockGoogleSignIn,
      createUserWithEmailAndPassword: jest.fn()
    });

    render(<SignUpPage />);
    fireEvent.click(screen.getByText('Sign up with Google'));
    
    expect(mockGoogleSignIn).toHaveBeenCalled();
  });

  it('should call createUserWithEmailAndPassword with correct credentials', async () => {
    const mockCreateUser = jest.fn();
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: jest.fn(),
      createUserWithEmailAndPassword: mockCreateUser
    });

    render(<SignUpPage />);
    
    // Fill in the form
    await userEvent.type(screen.getByPlaceholderText('First Name'), 'John');
    await userEvent.type(screen.getByPlaceholderText('Last Name'), 'Doe');
    await userEvent.type(screen.getByPlaceholderText('Email'), 'john.doe@example.com');
    await userEvent.type(screen.getByPlaceholderText('Password'), 'StrongPassword123');
    
    // Click sign up button
    fireEvent.click(screen.getByText('Sign Up'));
    
    expect(mockCreateUser).toHaveBeenCalledWith('john.doe@example.com', 'StrongPassword123', 'John', 'Doe');
  });

  it('should show error message when form fields are missing', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: jest.fn(),
      createUserWithEmailAndPassword: jest.fn()
    });

    render(<SignUpPage />);
    
    // Click sign up without filling in the form
    fireEvent.click(screen.getByText('Sign Up'));
    
    expect(screen.getByText('First name is required')).toBeInTheDocument();
    
    // Fill first name only
    await userEvent.type(screen.getByPlaceholderText('First Name'), 'John');
    fireEvent.click(screen.getByText('Sign Up'));
    
    expect(screen.getByText('Last name is required')).toBeInTheDocument();
    
    // Fill last name
    await userEvent.type(screen.getByPlaceholderText('Last Name'), 'Doe');
    fireEvent.click(screen.getByText('Sign Up'));
    
    expect(screen.getByText('Email is required')).toBeInTheDocument();
  });

  it('should show error message when email is invalid', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: jest.fn(),
      createUserWithEmailAndPassword: jest.fn()
    });

    render(<SignUpPage />);
    
    // Fill in form with invalid email
    await userEvent.type(screen.getByPlaceholderText('First Name'), 'John');
    await userEvent.type(screen.getByPlaceholderText('Last Name'), 'Doe');
    await userEvent.type(screen.getByPlaceholderText('Email'), 'invalid-email');
    await userEvent.type(screen.getByPlaceholderText('Password'), 'StrongPassword123');
    
    // Click sign up button
    fireEvent.click(screen.getByText('Sign Up'));
    
    expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
  });

  it('should show password strength indicator when typing password', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: jest.fn(),
      createUserWithEmailAndPassword: jest.fn()
    });

    render(<SignUpPage />);
    
    // Type a short password
    await userEvent.type(screen.getByPlaceholderText('Password'), 'weak');
    
    expect(screen.getByText('Password Strength:')).toBeInTheDocument();
    expect(screen.getByText('Password is too weak')).toBeInTheDocument();
    
    // Clear and type a strong password
    await userEvent.clear(screen.getByPlaceholderText('Password'));
    await userEvent.type(screen.getByPlaceholderText('Password'), 'StrongPassword123');
    
    expect(screen.getByText('Password Strength:')).toBeInTheDocument();
    expect(screen.queryByText('Password is too weak')).not.toBeInTheDocument();
  });

  it('should reject weak passwords on submit', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: jest.fn(),
      createUserWithEmailAndPassword: jest.fn()
    });

    render(<SignUpPage />);
    
    // Fill form with weak password
    await userEvent.type(screen.getByPlaceholderText('First Name'), 'John');
    await userEvent.type(screen.getByPlaceholderText('Last Name'), 'Doe');
    await userEvent.type(screen.getByPlaceholderText('Email'), 'john.doe@example.com');
    await userEvent.type(screen.getByPlaceholderText('Password'), 'weak');
    
    // Click sign up button
    fireEvent.click(screen.getByText('Sign Up'));
    
    expect(screen.getByText('Please choose a stronger password')).toBeInTheDocument();
  });

  it('should show loading state while signing up', async () => {
    const mockCreateUser = jest.fn().mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: jest.fn(),
      createUserWithEmailAndPassword: mockCreateUser
    });

    render(<SignUpPage />);
    
    // Fill in form with valid data
    await userEvent.type(screen.getByPlaceholderText('First Name'), 'John');
    await userEvent.type(screen.getByPlaceholderText('Last Name'), 'Doe');
    await userEvent.type(screen.getByPlaceholderText('Email'), 'john.doe@example.com');
    await userEvent.type(screen.getByPlaceholderText('Password'), 'StrongPassword123');
    
    // Click sign up button
    fireEvent.click(screen.getByText('Sign Up'));
    
    // Check loading state
    expect(screen.getByText('Signing Up...')).toBeInTheDocument();
  });

  it('should show error message when sign up fails', async () => {
    const mockError = new Error('Email already in use');
    const mockCreateUser = jest.fn().mockImplementation(() => Promise.reject(mockError));
    
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: jest.fn(),
      createUserWithEmailAndPassword: mockCreateUser
    });

    render(<SignUpPage />);
    
    // Fill in form with valid data
    await userEvent.type(screen.getByPlaceholderText('First Name'), 'John');
    await userEvent.type(screen.getByPlaceholderText('Last Name'), 'Doe');
    await userEvent.type(screen.getByPlaceholderText('Email'), 'john.doe@example.com');
    await userEvent.type(screen.getByPlaceholderText('Password'), 'StrongPassword123');
    
    // Click sign up button
    fireEvent.click(screen.getByText('Sign Up'));
    
    // Wait for error message
    await waitFor(() => {
      expect(screen.getByText(mockError.message)).toBeInTheDocument();
    });
  });

  it('should navigate to sign in page when clicking the sign in link', () => {
    (useAuth as jest.Mock).mockReturnValue({
      signInWithGoogle: jest.fn(),
      createUserWithEmailAndPassword: jest.fn()
    });

    render(<SignUpPage />);
    
    const signInLink = screen.getByText('Sign in');
    expect(signInLink).toBeInTheDocument();
    expect(signInLink.getAttribute('href')).toBe('/signin');
  });

  describe('Password Visibility Toggle', () => {
    it('should initially render password field with type password', () => {
      (useAuth as jest.Mock).mockReturnValue({
        signInWithGoogle: jest.fn(),
        createUserWithEmailAndPassword: jest.fn()
      });

      render(<SignUpPage />);
      
      const passwordField = screen.getByPlaceholderText('Password');
      expect(passwordField).toHaveAttribute('type', 'password');
      expect(screen.getByTestId('eye-icon')).toBeInTheDocument();
      expect(screen.queryByTestId('eye-slash-icon')).not.toBeInTheDocument();
    });

    it('should toggle password visibility when eye icon is clicked', async () => {
      (useAuth as jest.Mock).mockReturnValue({
        signInWithGoogle: jest.fn(),
        createUserWithEmailAndPassword: jest.fn()
      });

      render(<SignUpPage />);
      
      const passwordField = screen.getByPlaceholderText('Password');
      const toggleButton = screen.getByLabelText('Show password');
      
      // Initial state: password is hidden
      expect(passwordField).toHaveAttribute('type', 'password');
      expect(screen.getByTestId('eye-icon')).toBeInTheDocument();
      
      // Click toggle button to show password
      await userEvent.click(toggleButton);
      
      // Password should now be visible
      expect(passwordField).toHaveAttribute('type', 'text');
      expect(screen.getByTestId('eye-slash-icon')).toBeInTheDocument();
      expect(screen.queryByTestId('eye-icon')).not.toBeInTheDocument();
      expect(toggleButton).toHaveAttribute('aria-label', 'Hide password');
      
      // Click toggle button again to hide password
      await userEvent.click(toggleButton);
      
      // Password should be hidden again
      expect(passwordField).toHaveAttribute('type', 'password');
      expect(screen.getByTestId('eye-icon')).toBeInTheDocument();
      expect(screen.queryByTestId('eye-slash-icon')).not.toBeInTheDocument();
      expect(toggleButton).toHaveAttribute('aria-label', 'Show password');
    });

    it('should correctly handle password strength assessment with toggled visibility', async () => {
      (useAuth as jest.Mock).mockReturnValue({
        signInWithGoogle: jest.fn(),
        createUserWithEmailAndPassword: jest.fn()
      });

      render(<SignUpPage />);
      
      const passwordField = screen.getByPlaceholderText('Password');
      const toggleButton = screen.getByLabelText('Show password');
      
      // Type a weak password
      await userEvent.type(passwordField, 'weak');
      
      // Check password strength indicator
      expect(screen.getByText('Password Strength:')).toBeInTheDocument();
      expect(screen.getByText('Password is too weak')).toBeInTheDocument();
      
      // Toggle password visibility
      await userEvent.click(toggleButton);
      
      // Password should be visible but strength indicator should still work
      expect(passwordField).toHaveAttribute('type', 'text');
      expect(screen.getByText('Password Strength:')).toBeInTheDocument();
      expect(screen.getByText('Password is too weak')).toBeInTheDocument();
      
      // Clear and type a strong password with visibility on
      await userEvent.clear(passwordField);
      await userEvent.type(passwordField, 'StrongPassword123');
      
      // Strength indicator should update correctly
      expect(screen.getByText('Password Strength:')).toBeInTheDocument();
      expect(screen.queryByText('Password is too weak')).not.toBeInTheDocument();
    });
  });
}); 