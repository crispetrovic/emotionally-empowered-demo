'use client';

import { useState, useEffect, ComponentType } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import zxcvbn, { ZXCVBNResult } from 'zxcvbn';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

// Type the icons to prevent TypeScript errors
const EyeIcon = FaEye as ComponentType<{ size?: number }>;
const EyeSlashIcon = FaEyeSlash as ComponentType<{ size?: number }>;

export default function SignUpPage() {
  const router = useRouter();
  const { signInWithGoogle, createUserWithEmailAndPassword } = useAuth();
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState<ZXCVBNResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  // Toggle password visibility
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const password = e.target.value;
    setPassword(password);
    const result = zxcvbn(password);
    setPasswordStrength(result);
  };

  const validateForm = () => {
    if (!firstName.trim()) {
      setError('First name is required');
      return false;
    }
    if (!lastName.trim()) {
      setError('Last name is required');
      return false;
    }
    if (!email.trim()) {
      setError('Email is required');
      return false;
    }
    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return false;
    }
    if (!password) {
      setError('Password is required');
      return false;
    }
    if (passwordStrength && passwordStrength.score < 3) {
      setError('Please choose a stronger password');
      return false;
    }
    return true;
  };

  const handleSignUp = async () => {
    setError('');
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    try {
      await createUserWithEmailAndPassword(email, password, firstName, lastName);
      // The redirect will be handled in the AuthContext
    } catch (error: unknown) {
      console.error("Sign-up error:", error);
      if (error && typeof error === 'object' && 'message' in error) {
        setError((error as { message?: string }).message || 'An error occurred during sign-up');
      } else {
        setError('An error occurred during sign-up');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-start px-4 pt-12" style={{ background: 'linear-gradient(to bottom, white, rgba(236, 210, 250, 1))' }}>
      <div className="max-w-md w-full space-y-4 text-center" style={{ transform: 'translateY(-20px)' }}>
        <div className="flex flex-col items-center">
          <img 
            src="/images/ee-logo.svg" 
            alt="Emotionally Empowered Logo" 
            width={140} 
            height={140}
            className=""
          />
          <h1 className="text-2xl font-semibold text-gray-900 -mt-3">
            Become Emotionally Empowered
          </h1>
        </div>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
            <span className="block sm:inline">{error}</span>
          </div>
        )}
        
        <input
          type="text"
          placeholder="First Name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          className="mb-4 p-2 border border-gray-300 rounded w-full text-black bg-white"
          required
        />
        <input
          type="text"
          placeholder="Last Name"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          className="mb-4 p-2 border border-gray-300 rounded w-full text-black bg-white"
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 p-2 border border-gray-300 rounded w-full text-black bg-white"
          required
        />
        <div className="relative flex items-center">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            value={password}
            onChange={handlePasswordChange}
            className="p-2 border border-gray-300 rounded w-full text-black bg-white"
            required
          />
          <button
            type="button"
            onClick={togglePasswordVisibility}
            className="ml-2 flex items-center text-gray-600 hover:text-purple-600"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
          </button>
        </div>
        {passwordStrength && (
          <div className="text-left mb-4">
            <div className="flex items-center mb-1">
              <p>Password Strength:</p>
              <div className="ml-2 flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className={`h-full ${
                    passwordStrength.score === 0 ? 'bg-red-500' :
                    passwordStrength.score === 1 ? 'bg-orange-500' :
                    passwordStrength.score === 2 ? 'bg-yellow-500' :
                    passwordStrength.score === 3 ? 'bg-blue-500' :
                    'bg-green-500'
                  }`}
                  style={{ width: `${(passwordStrength.score + 1) * 20}%` }}
                />
              </div>
            </div>
            {passwordStrength.feedback.warning && (
              <p className="text-red-600 text-sm">{passwordStrength.feedback.warning}</p>
            )}
            {passwordStrength.feedback.suggestions.length > 0 && (
              <p className="text-gray-600 text-sm">{passwordStrength.feedback.suggestions.join(' ')}</p>
            )}
          </div>
        )}
        <button
          onClick={handleSignUp}
          disabled={loading}
          className={`w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-white ${
            loading ? 'bg-purple-400' : 'bg-purple-600 hover:bg-purple-700'
          } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors mb-4`}
        >
          {loading ? 'Signing Up...' : 'Sign Up'}
        </button>
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-gray-500">Or</span>
          </div>
        </div>
        <button
          onClick={signInWithGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors mb-4"
        >
          <img 
            src="/google-icon.svg" 
            alt="Google" 
            className="w-5 h-5 mr-2"
          />
          Sign up with Google
        </button>
        <p className="text-gray-600">
          Already have an account? <a href="/signin" className="text-purple-700">Sign in</a>
        </p>
      </div>
    </div>
  );
} 