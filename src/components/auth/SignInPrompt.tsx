import { useAuth } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useState } from 'react';

interface SignInPromptProps {
  message?: string;
}

export default function SignInPrompt({ message }: SignInPromptProps) {
  const { signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleEmailSignIn = () => {
    // Implement email/password sign-in logic here
  };

  return (
    <Card className="animate-fade-in" data-testid="sign-in-prompt">
      <div className="text-center py-8">
        <h3 className="text-xl font-semibold text-purple-700 mb-4">
          Welcome to Emotionally Empowered
        </h3>
        <p className="text-gray-600 mb-6">
          {message || "Please sign in to track and view your emotional journey"}
        </p>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 p-2 border border-gray-300 rounded"
          data-testid="email-input"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 p-2 border border-gray-300 rounded"
          data-testid="password-input"
        />
        <Button
          onClick={handleEmailSignIn}
          className="mb-4"
          data-testid="email-sign-in-button"
        >
          Sign in with Email
        </Button>
        <Button
          onClick={signInWithGoogle}
          className="inline-flex items-center mb-4"
          data-testid="google-sign-in-button"
        >
          <img 
            src="/google-icon.svg" 
            alt="Google" 
            className="w-5 h-5 mr-2"
          />
          Sign in with Google
        </Button>
        <p className="text-gray-600">
          Don't have an account? <a href="/signup" className="text-purple-700">Sign up</a>
        </p>
      </div>
    </Card>
  );
} 