import { User } from 'firebase/auth';

export const mockUseAuth = jest.fn().mockReturnValue({
  user: null as User | null,
  loading: false,
  error: null as Error | null,
  signIn: jest.fn(),
  signOut: jest.fn(),
  setError: jest.fn(),
}); 