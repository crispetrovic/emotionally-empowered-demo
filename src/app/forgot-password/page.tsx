'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebase';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Email format validation
  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleResetPassword = async () => {
    // Reset previous messages
    setError('');
    setSuccess(false);
    
    // Validate email
    if (!email.trim()) {
      setError('Email is required');
      return;
    }
    
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess(true);
    } catch (error: any) {
      console.error('Password reset error:', error);
      if (error.code === 'auth/user-not-found') {
        // For security reasons, don't reveal if the email exists or not
        setSuccess(true);
      } else {
        setError(error.message || 'An error occurred while sending the reset email');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-start px-4 pt-12" 
      style={{ background: 'linear-gradient(to bottom, white, rgba(236, 210, 250, 1))' }}
    >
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
            Reset Your Password
          </h1>
          <p className="text-gray-600 mt-1">
            Enter your email address and we'll send you a link to reset your password.
          </p>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative" role="alert">
            <span className="block sm:inline">
              If an account exists with this email, a password reset link has been sent. Please check your inbox.
            </span>
          </div>
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-2 border border-gray-300 rounded text-black bg-white"
          disabled={loading || success}
        />

        <button
          onClick={handleResetPassword}
          disabled={loading || success}
          className={`w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-white ${
            loading || success ? 'bg-purple-400' : 'bg-purple-600 hover:bg-purple-700'
          } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors`}
        >
          {loading ? 'Sending...' : success ? 'Email Sent' : 'Send Reset Link'}
        </button>

        <div className="mt-4">
          <a href="/signin" className="text-purple-700">
            Back to Sign In
          </a>
        </div>
      </div>
    </div>
  );
} 