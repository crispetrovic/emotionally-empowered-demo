'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import Button from './Button';

interface LinkButtonProps {
  children: ReactNode;
  href: string;
  variant?: 'primary' | 'secondary' | 'outline';
  fullWidth?: boolean;
  className?: string;
}

export default function LinkButton({ 
  children, 
  href,
  variant = 'primary', 
  fullWidth = false,
  className = '',
  ...props 
}: LinkButtonProps) {
  const baseStyles = 'px-4 py-2 rounded-full font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors theme-transition';
  
  const variantStyles = {
    primary: 'bg-purple-600 dark:bg-purple-500 text-white hover:bg-purple-700 dark:hover:bg-purple-400 focus:ring-purple-500',
    secondary: 'bg-purple-100 dark:bg-purple-900/90 text-purple-700 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-800 focus:ring-purple-500',
    outline: 'border border-purple-600 dark:border-purple-400 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/50 focus:ring-purple-500'
  };
  
  const widthStyles = fullWidth ? 'w-full' : '';
  
  return (
    <Link 
      href={href}
      className={`inline-block text-center ${baseStyles} ${variantStyles[variant]} ${widthStyles} ${className}`}
      {...props}
    >
      {children}
    </Link>
  );
} 