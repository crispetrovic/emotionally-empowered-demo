/**
 * Button Component Tests
 * 
 * Tests for the Button component including variants, 
 * full width mode, and event handling.
 */

import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import Button from '@/components/ui/Button';

describe('Button Component', () => {
  it('renders correctly with default props', () => {
    render(<Button>Click me</Button>);
    
    const button = screen.getByRole('button', { name: 'Click me' });
    
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('Click me');
    
    // Should have primary variant classes by default
    expect(button).toHaveClass('bg-purple-600');
    expect(button).toHaveClass('text-white');
    
    // Should not be full width by default
    expect(button).not.toHaveClass('w-full');
  });
  
  it('applies the primary variant styles', () => {
    render(<Button variant="primary">Primary Button</Button>);
    
    const button = screen.getByRole('button', { name: 'Primary Button' });
    
    expect(button).toHaveClass('bg-purple-600');
    expect(button).toHaveClass('text-white');
    expect(button).toHaveClass('hover:bg-purple-700');
  });
  
  it('applies the secondary variant styles', () => {
    render(<Button variant="secondary">Secondary Button</Button>);
    
    const button = screen.getByRole('button', { name: 'Secondary Button' });
    
    expect(button).toHaveClass('bg-purple-100');
    expect(button).toHaveClass('text-purple-700');
    expect(button).toHaveClass('hover:bg-purple-200');
  });
  
  it('applies the outline variant styles', () => {
    render(<Button variant="outline">Outline Button</Button>);
    
    const button = screen.getByRole('button', { name: 'Outline Button' });
    
    expect(button).toHaveClass('border');
    expect(button).toHaveClass('border-purple-600');
    expect(button).toHaveClass('text-purple-600');
    expect(button).toHaveClass('hover:bg-purple-50');
  });
  
  it('applies full width styles when fullWidth is true', () => {
    render(<Button fullWidth>Full Width Button</Button>);
    
    const button = screen.getByRole('button', { name: 'Full Width Button' });
    
    expect(button).toHaveClass('w-full');
  });
  
  it('merges additional className prop correctly', () => {
    render(<Button className="custom-class">Button with Custom Class</Button>);
    
    const button = screen.getByRole('button', { name: 'Button with Custom Class' });
    
    expect(button).toHaveClass('custom-class');
    // Should still have default classes
    expect(button).toHaveClass('bg-purple-600');
  });
  
  it('handles click events', () => {
    const handleClick = jest.fn();
    
    render(<Button onClick={handleClick}>Clickable Button</Button>);
    
    const button = screen.getByRole('button', { name: 'Clickable Button' });
    fireEvent.click(button);
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
  
  it('can be disabled', () => {
    const handleClick = jest.fn();
    
    render(
      <Button onClick={handleClick} disabled>
        Disabled Button
      </Button>
    );
    
    const button = screen.getByRole('button', { name: 'Disabled Button' });
    
    expect(button).toBeDisabled();
    
    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });
  
  it('forwards additional props to the button element', () => {
    render(
      <Button 
        type="submit" 
        aria-label="Submit Form"
        data-testid="submit-button"
      >
        Submit
      </Button>
    );
    
    // Use data-testid instead of role+name since aria-label overrides accessible name
    const button = screen.getByTestId('submit-button');
    
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveAttribute('aria-label', 'Submit Form');
    expect(button).toHaveTextContent('Submit');
  });
}); 