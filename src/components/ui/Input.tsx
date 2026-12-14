'use client';

import { InputHTMLAttributes, TextareaHTMLAttributes, forwardRef } from 'react';

interface InputBaseProps {
  label?: string;
  error?: string;
  multiline?: boolean;
  name: string;
}

type InputProps = InputBaseProps & 
  (InputHTMLAttributes<HTMLInputElement> | TextareaHTMLAttributes<HTMLTextAreaElement>);

const Input = forwardRef<HTMLInputElement | HTMLTextAreaElement, InputProps>(
  ({ label, error, multiline = false, className = '', name, ...props }, ref) => {
    const baseStyles = 'w-full px-3 py-2 bg-gray-50 dark:bg-dark-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent theme-transition';
    const errorStyles = error ? 'border-red-500' : 'border-gray-300 dark:border-dark-border';
    const inputId = `${name}-input`;
    
    return (
      <div className="mb-4">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1 theme-transition">
            {label}
          </label>
        )}
        
        {multiline ? (
          <textarea
            id={inputId}
            ref={ref as React.RefObject<HTMLTextAreaElement>}
            className={`${baseStyles} ${errorStyles} ${className}`}
            {...props as TextareaHTMLAttributes<HTMLTextAreaElement>}
          />
        ) : (
          <input
            id={inputId}
            ref={ref as React.RefObject<HTMLInputElement>}
            className={`${baseStyles} ${errorStyles} ${className}`}
            {...props as InputHTMLAttributes<HTMLInputElement>}
          />
        )}
        
        {error && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
