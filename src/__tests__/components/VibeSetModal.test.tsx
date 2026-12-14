import { render, screen, fireEvent } from '@testing-library/react';
import VibeSetModal from '@/components/VibeSetModal';

describe('VibeSetModal', () => {
  const mockOnClose = jest.fn();
  const testVibe = "You are valuable";

  beforeEach(() => {
    mockOnClose.mockClear();
  });

  it('should not render when isOpen is false', () => {
    render(
      <VibeSetModal
        isOpen={false}
        onClose={mockOnClose}
        vibe={testVibe}
      />
    );

    expect(screen.queryByText('Vibe Set Successfully!')).not.toBeInTheDocument();
  });

  it('should render when isOpen is true', () => {
    render(
      <VibeSetModal
        isOpen={true}
        onClose={mockOnClose}
        vibe={testVibe}
      />
    );

    expect(screen.getByText('Vibe Set Successfully!')).toBeInTheDocument();
    expect(screen.getByText(`"${testVibe}"`)).toBeInTheDocument();
    expect(screen.getByText("Let's go!")).toBeInTheDocument();
  });

  it('should call onClose when clicking the backdrop', () => {
    render(
      <VibeSetModal
        isOpen={true}
        onClose={mockOnClose}
        vibe={testVibe}
      />
    );

    const backdrop = screen.getByTestId('modal-backdrop');
    fireEvent.click(backdrop);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when clicking the "Let\'s go!" button', () => {
    render(
      <VibeSetModal
        isOpen={true}
        onClose={mockOnClose}
        vibe={testVibe}
      />
    );

    const button = screen.getByText("Let's go!");
    fireEvent.click(button);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should display the correct vibe message', () => {
    const customVibe = "You are amazing";
    render(
      <VibeSetModal
        isOpen={true}
        onClose={mockOnClose}
        vibe={customVibe}
      />
    );

    expect(screen.getByText(`"${customVibe}"`)).toBeInTheDocument();
  });

  it('should have the correct modal positioning', () => {
    render(
      <VibeSetModal
        isOpen={true}
        onClose={mockOnClose}
        vibe={testVibe}
      />
    );

    const modal = screen.getByRole('dialog');
    expect(modal).toHaveClass('left-[40%]');
    expect(modal).toHaveClass('top-[30%]');
  });
}); 