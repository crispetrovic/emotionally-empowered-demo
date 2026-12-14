import React from 'react';

interface ChallengeDaysProgressProps {
  completedDays: number;
  totalDays?: number;
}

const ChallengeDaysProgress: React.FC<ChallengeDaysProgressProps> = ({ 
  completedDays,
  totalDays = 7
}) => {
  return (
    <div className="flex items-center justify-center gap-2">
      {Array.from({ length: totalDays }).map((_, index) => (
        <div
          key={index}
          className={`w-4 h-4 rounded-full border-2 transition-colors duration-300 ${
            index < completedDays
              ? 'bg-purple-600 border-purple-600'
              : 'bg-white border-purple-200'
          }`}
          title={`Day ${index + 1}${index < completedDays ? ' - Completed' : ''}`}
        />
      ))}
    </div>
  );
};

export default ChallengeDaysProgress; 