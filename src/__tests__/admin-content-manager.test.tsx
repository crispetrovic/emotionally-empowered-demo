import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import ContentManagerPage from '@/app/admin/content-manager/page';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock AuthContext
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

// Mock fetch
global.fetch = jest.fn();

// Mock UI components
jest.mock('@/components/layout/Layout', () => ({
  __esModule: true,
  default: ({ children, title }: { children: React.ReactNode; title: string }) => (
    <div data-testid="mock-layout">
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

jest.mock('@/components/ui/Card', () => ({
  __esModule: true,
  default: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div data-testid="mock-card" className={className}>
      {children}
    </div>
  ),
}));

jest.mock('@/components/ui/Button', () => ({
  __esModule: true,
  default: ({ children, onClick, className }: { children: React.ReactNode; onClick?: () => void; className?: string }) => (
    <button 
      onClick={onClick} 
      data-testid="mock-button" 
      className={className}
    >
      {children}
    </button>
  ),
}));

describe('Content Manager Admin Page', () => {
  const mockRouter = {
    push: jest.fn(),
  };
  
  const mockAdminUser = {
    uid: 'admin-user-id',
    email: 'admin@example.com',
    getIdToken: jest.fn().mockResolvedValue('mock-admin-token')
  };
  
  const mockRegularUser = {
    uid: 'regular-user-id',
    email: 'regular@example.com',
    getIdToken: jest.fn().mockResolvedValue('mock-token')
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    // Default fetch mock: always return lessons for /api/admin/lessons
    (global.fetch as jest.Mock).mockImplementation((url, options) => {
      if (url === '/api/admin/lessons') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            lessons: [
              { id: 1, title: 'Practice Presence in the Moment', content: 'Lesson 1 content' },
              { id: 2, title: 'Practice Self-Awareness', content: 'Lesson 2 content' },
            ]
          }),
        });
      }
      // Default for other endpoints
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  it('redirects non-admin users to home page', async () => {
    // Set up a regular user
    (useAuth as jest.Mock).mockReturnValue({
      user: mockRegularUser,
      loading: false,
      isAdmin: false
    });

    render(<ContentManagerPage />);
    
    // Wait for the redirect to happen
    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/home');
    });
  });

  it('allows admin users to access the page', async () => {
    // Set up an admin user
    (useAuth as jest.Mock).mockReturnValue({
      user: mockAdminUser,
      loading: false,
      isAdmin: true
    });

    render(<ContentManagerPage />);
    
    // Check that the admin title is displayed
    await waitFor(() => {
      expect(screen.getByText('Admin: Lesson Content Manager')).toBeInTheDocument();
    });
    
    // Should not redirect
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('shows a loading state while checking admin status', () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: mockAdminUser,
      loading: true,
      isAdmin: false
    });

    render(<ContentManagerPage />);
    
    // Should show loading (at least one element with 'Loading...')
    const loadingElements = screen.getAllByText('Loading...');
    expect(loadingElements.length).toBeGreaterThan(0);
  });

  it('loads lesson data when a lesson is selected', async () => {
    // Set up an admin user
    (useAuth as jest.Mock).mockReturnValue({
      user: mockAdminUser,
      loading: false,
      isAdmin: true
    });

    render(<ContentManagerPage />);
    
    // Wait for the component to fully render
    await waitFor(() => {
      expect(screen.getByText('Admin: Lesson Content Manager')).toBeInTheDocument();
    });
    
    // Check that lesson 1 data is loaded by default
    expect(screen.getByLabelText('Lesson Title')).toHaveValue('Practice Presence in the Moment');
    
    // Select lesson 2
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '2' } });
    
    // Check that lesson 2 data is loaded
    await waitFor(() => {
      expect(screen.getByLabelText('Lesson Title')).toHaveValue('Practice Self-Awareness');
    });
  });
  
  it('submits form data to update lesson content', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: mockAdminUser,
      loading: false,
      isAdmin: true
    });
    // Mock both lessons fetch and update call
    (global.fetch as jest.Mock).mockImplementation((url, options) => {
      if (url === '/api/admin/lessons') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            lessons: [
              { id: 1, title: 'Practice Presence in the Moment', content: 'Lesson 1 content' },
              { id: 2, title: 'Practice Self-Awareness', content: 'Lesson 2 content' },
            ]
          }),
        });
      }
      if (url === '/api/admin/update-lesson-content') {
        return Promise.resolve({
          ok: true,
          json: jest.fn().mockResolvedValue({
            message: 'Lesson content updated successfully'
          })
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
    render(<ContentManagerPage />);
    await waitFor(() => {
      expect(screen.getByText('Admin: Lesson Content Manager')).toBeInTheDocument();
    });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
    // Wait for the form to render
    await waitFor(() => {
      expect(screen.getByLabelText('Lesson Title')).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText('Lesson Title'), { target: { value: 'Updated Lesson Title' } });
    const lessonContentTextarea = screen.getByLabelText('Lesson Content');
    fireEvent.change(lessonContentTextarea, { target: { value: 'Updated lesson content with better formatting.' } });
    fireEvent.submit(screen.getByTestId('lesson-form'));
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/admin/update-lesson-content',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Authorization': 'Bearer mock-admin-token'
          }),
          body: expect.stringContaining('Updated Lesson Title')
        })
      );
    });
  });
  
  it('handles API errors when updating content', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: mockAdminUser,
      loading: false,
      isAdmin: true
    });
    // Mock both lessons fetch and update call (fail)
    (global.fetch as jest.Mock).mockImplementation((url, options) => {
      if (url === '/api/admin/lessons') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            lessons: [
              { id: 1, title: 'Practice Presence in the Moment', content: 'Lesson 1 content' },
              { id: 2, title: 'Practice Self-Awareness', content: 'Lesson 2 content' },
            ]
          }),
        });
      }
      if (url === '/api/admin/update-lesson-content') {
        return Promise.resolve({
          ok: false,
          json: jest.fn().mockResolvedValue({
            error: 'Permission denied'
          })
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
    render(<ContentManagerPage />);
    await waitFor(() => {
      expect(screen.getByText('Admin: Lesson Content Manager')).toBeInTheDocument();
    });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
    // Wait for the form to render
    await waitFor(() => {
      expect(screen.getByLabelText('Lesson Title')).toBeInTheDocument();
    });
    fireEvent.submit(screen.getByTestId('lesson-form'));
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/admin/update-lesson-content',
        expect.any(Object)
      );
      // Error message should appear, but we need to mock how its shown
    });
  });
  
  it('redirects unauthenticated users to sign in', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: false
    });
    // Use default fetch mock (lessons always present)
    await act(async () => {
      render(<ContentManagerPage />);
    });
    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/login');
    });
  });
}); 