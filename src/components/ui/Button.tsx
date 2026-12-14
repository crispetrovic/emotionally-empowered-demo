'use client';

import { ButtonHTMLAttributes, ReactNode } from 'react';

// [2024-06-09] Add debugging for client/server component issues
console.log('[CLIENT COMPONENT] Button.tsx - Client component loaded');

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'outline';
  fullWidth?: boolean;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function Button({ 
  children, 
  variant = 'primary', 
  fullWidth = false,
  loading = false,
  size = 'md',
  className = '',
  disabled,
  onClick,
  ...props 
}: ButtonProps) {
  // [2024-06-09] Debug onClick to check if it's a valid function
  if (onClick !== undefined) {
    console.log('Button received onClick handler:', typeof onClick === 'function' ? 'Valid function' : 'INVALID - Not a function');
  }
  
  const baseStyles = 'rounded-full font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors theme-transition';
  
  const variantStyles = {
    primary: 'bg-purple-600 dark:bg-purple-500 text-white hover:bg-purple-700 dark:hover:bg-purple-400 focus:ring-purple-500',
    secondary: 'bg-purple-100 dark:bg-purple-900/90 text-purple-700 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-800 focus:ring-purple-500',
    outline: 'border border-purple-600 dark:border-purple-400 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/50 focus:ring-purple-500'
  };
  
  const sizeStyles = {
    sm: 'px-3 py-1 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg'
  };
  
  const widthStyles = fullWidth ? 'w-full' : '';
  
  // Create a safe onClick handler
  const safeOnClick = typeof onClick === 'function' 
    ? onClick 
    : onClick !== undefined 
      ? (e: React.MouseEvent<HTMLButtonElement>) => {
          console.error('Button received invalid onClick handler:', onClick);
          e.preventDefault();
        }
      : undefined;
  
  console.log(`Rendering Button with variant ${variant}, onClick: ${safeOnClick ? 'defined' : 'undefined'}`);
  
  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${widthStyles} ${className} ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
      disabled={disabled || loading}
      onClick={safeOnClick}
      {...props}
    >
      {loading ? (
        <span className="flex items-center justify-center">
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          {children}
        </span>
      ) : (
        children
      )}
    </button>
  );
}
