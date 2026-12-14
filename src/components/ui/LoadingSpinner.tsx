'use client';

import React from 'react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  role?: string;
  'aria-label'?: string;
}

export default function LoadingSpinner({ 
  size = 'md',
  role = 'status',
  'aria-label': ariaLabel = 'Loading...'
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <div className="flex justify-center items-center">
      <div
        className={`${sizeClasses[size]} animate-spin rounded-full border-4 border-purple-200 dark:border-purple-800 border-t-purple-600 dark:border-t-purple-400 theme-transition`}
        role={role}
        aria-label={ariaLabel}
        data-testid="loading-spinner"
      >
        <span className="sr-only">Loading...</span>
      </div>
    </div>
  );
} 