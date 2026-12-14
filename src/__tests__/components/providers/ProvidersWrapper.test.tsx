import { render, screen } from '@testing-library/react';
import ProvidersWrapper from '@/components/providers/ProvidersWrapper';
import { usePathname } from 'next/navigation';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  usePathname: jest.fn()
}));

// Mock EntriesProvider
jest.mock('@/context/EntriesContext', () => ({
  EntriesProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="entries-provider">{children}</div>
  )
}));

describe('ProvidersWrapper', () => {
  const mockUsePathname = usePathname as jest.Mock;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  it('should wrap children with EntriesProvider for pages that need it', () => {
    // Mock pathname to a page that needs EntriesProvider
    mockUsePathname.mockReturnValue('/chart');

    render(
      <ProvidersWrapper>
        <div data-testid="test-child">Test Content</div>
      </ProvidersWrapper>
    );

    // Should find the EntriesProvider wrapper
    expect(screen.getByTestId('entries-provider')).toBeInTheDocument();
    // Should find the child content
    expect(screen.getByTestId('test-child')).toBeInTheDocument();
  });

  it('should not wrap children with EntriesProvider for pages that do not need it', () => {
    // Mock pathname to a page that doesn't need EntriesProvider
    mockUsePathname.mockReturnValue('/settings');

    render(
      <ProvidersWrapper>
        <div data-testid="test-child">Test Content</div>
      </ProvidersWrapper>
    );

    // Should not find the EntriesProvider wrapper
    expect(screen.queryByTestId('entries-provider')).not.toBeInTheDocument();
    // Should find the child content directly
    expect(screen.getByTestId('test-child')).toBeInTheDocument();
  });

  it('should handle undefined pathname', () => {
    // Mock undefined pathname
    mockUsePathname.mockReturnValue(undefined);

    render(
      <ProvidersWrapper>
        <div data-testid="test-child">Test Content</div>
      </ProvidersWrapper>
    );

    // Should not find the EntriesProvider wrapper
    expect(screen.queryByTestId('entries-provider')).not.toBeInTheDocument();
    // Should find the child content directly
    expect(screen.getByTestId('test-child')).toBeInTheDocument();
  });

  it('should handle nested paths correctly', () => {
    // Mock pathname to a nested path under a page that needs EntriesProvider
    mockUsePathname.mockReturnValue('/chart/some-nested-path');

    render(
      <ProvidersWrapper>
        <div data-testid="test-child">Test Content</div>
      </ProvidersWrapper>
    );

    // Should find the EntriesProvider wrapper
    expect(screen.getByTestId('entries-provider')).toBeInTheDocument();
    // Should find the child content
    expect(screen.getByTestId('test-child')).toBeInTheDocument();
  });
}); 