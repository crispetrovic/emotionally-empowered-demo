'use client';

import { ReactNode } from 'react';

interface ProgressBarProps {
  progress: number;
  label?: string;
}

export default function ProgressBar({ progress, label }: ProgressBarProps) {
  // Ensure progress is between 0 and 100
  const normalizedProgress = Math.min(Math.max(progress, 0), 100);
  
  return (
    <div className="w-full">
      <div className="relative h-4 bg-gray-200 rounded-full overflow-hidden">
        <div 
          className="absolute top-0 left-0 h-full bg-purple-600 transition-all duration-500 ease-in-out"
          style={{ width: `${normalizedProgress}%` }}
        />
      </div>
      {label && (
        <div className="mt-1 text-xs text-gray-600 text-right">
          {label}
        </div>
      )}
    </div>
  );
}
