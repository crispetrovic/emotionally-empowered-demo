import React from 'react';

interface CompletedChallengeProps {
  message?: string;
}

const CompletedChallenge: React.FC<CompletedChallengeProps> = ({ 
  message = "Great job! You've completed today's challenge." 
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-6 bg-green-50 rounded-lg border border-green-200">
      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
        <svg 
          className="w-6 h-6 text-green-600" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M5 13l4 4L19 7" 
          />
        </svg>
      </div>
      <p className="text-green-800 text-lg font-medium text-center">
        {message}
      </p>
    </div>
  );
};

export default CompletedChallenge; 