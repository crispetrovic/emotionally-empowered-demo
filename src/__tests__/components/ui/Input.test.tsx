/**
 * Input Component Tests
 * 
 * Tests for the Input component including 
 * standard input, textarea mode, labels, 
 * error handling, and event handling.
 */

import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import Input from '@/components/ui/Input';
import { useState, ChangeEvent } from 'react';

describe('Input Component', () => {
  it('renders a standard input element', () => {
    render(<Input name="test-input" placeholder="Enter value" />);
    
    const input = screen.getByPlaceholderText('Enter value');
    
    expect(input).toBeInTheDocument();
    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveClass('bg-gray-50');
    expect(input).toHaveClass('border-gray-300');
  });
  
  it('renders a label when provided', () => {
    render(<Input name="username" label="Username" placeholder="Enter username" />);
    
    const label = screen.getByText('Username');
    const input = screen.getByPlaceholderText('Enter username');
    
    expect(label).toBeInTheDocument();
    expect(label.tagName).toBe('LABEL');
    expect(input).toBeInTheDocument();
  });
  
  it('renders a textarea when multiline is true', () => {
    render(<Input name="description" multiline placeholder="Enter description" />);
    
    const textarea = screen.getByPlaceholderText('Enter description');
    
    expect(textarea).toBeInTheDocument();
    expect(textarea.tagName).toBe('TEXTAREA');
  });
  
  it('applies error styles and shows error message', () => {
    const errorMessage = 'This field is required';
    render(<Input name="required-field" error={errorMessage} placeholder="Required field" />);
    
    const input = screen.getByPlaceholderText('Required field');
    const error = screen.getByText(errorMessage);
    
    expect(input).toHaveClass('border-red-500');
    expect(error).toBeInTheDocument();
    expect(error).toHaveClass('text-red-600');
  });
  
  it('passes additional props to the input element', () => {
    render(
      <Input 
        name="email"
        type="email"
        placeholder="Email"
        maxLength={50}
        required
        data-testid="email-input"
      />
    );
    
    const input = screen.getByPlaceholderText('Email');
    
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('maxLength', '50');
    expect(input).toHaveAttribute('required');
    expect(input).toHaveAttribute('data-testid', 'email-input');
  });
  
  it('handles change events correctly', () => {
    const handleChange = jest.fn();
    
    render(<Input name="test-input" placeholder="Test input" onChange={handleChange} />);
    
    const input = screen.getByPlaceholderText('Test input');
    fireEvent.change(input, { target: { value: 'test value' } });
    
    expect(handleChange).toHaveBeenCalledTimes(1);
  });
  
  it('works with controlled component pattern', () => {
    // Create a simple controlled component for testing
    function ControlledInput() {
      const [value, setValue] = useState('');
      
      return (
        <div>
          <Input 
            name="controlled-input"
            value={value}
            onChange={(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue(e.target.value)}
            placeholder="Controlled input"
          />
          <div data-testid="value-display">{value}</div>
        </div>
      );
    }
    
    render(<ControlledInput />);
    
    const input = screen.getByPlaceholderText('Controlled input');
    const display = screen.getByTestId('value-display');
    
    expect(display).toHaveTextContent('');
    
    fireEvent.change(input, { target: { value: 'new value' } });
    
    expect(display).toHaveTextContent('new value');
  });
  
  it('forwards ref to the input element', () => {
    const ref = jest.fn();
    
    render(<Input name="ref-input" ref={ref} placeholder="Input with ref" />);
    
    expect(ref).toHaveBeenCalled();
  });
  
  it('applies additional className correctly', () => {
    render(<Input name="styled-input" className="custom-class" placeholder="Styled input" />);
    
    const input = screen.getByPlaceholderText('Styled input');
    
    expect(input).toHaveClass('custom-class');
    // Should still have the base styles
    expect(input).toHaveClass('bg-gray-50');
  });
}); 