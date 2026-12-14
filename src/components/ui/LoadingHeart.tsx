import React from 'react';

interface LoadingHeartProps {
  size?: number;
  color?: string;
  fullScreen?: boolean;
  message?: string;
}

export default function LoadingHeart({ 
  size = 64, 
  color = '#7c3aed', 
  fullScreen = true,
  message = "Loading..." 
}: LoadingHeartProps) {
  // Convert the color to its primary, secondary, and tertiary variations
  const primaryColor = color;
  const secondaryColor = color; // Could use a lighter shade in a more complex implementation
  const tertiaryColor = color; // Could use a darker shade in a more complex implementation

  // Calculate the component size
  const width = size;
  const height = size;

  // Define the component's container classes
  const containerClasses = fullScreen 
    ? "fixed inset-0 flex flex-col items-center justify-center bg-white bg-opacity-75"
    : "flex flex-col items-center justify-center";

  return (
    <div className={containerClasses}>
      <div data-testid="loading-heart" className="relative" style={{ width: `${width}px`, height: `${height}px` }}>
        <svg
          viewBox="0 0 24 24"
          className="w-full h-full filter drop-shadow-lg"
          style={{
            animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            transformOrigin: 'center',
          }}
        >
          {/* Enhanced gradient and filter definitions */}
          <defs>
            <linearGradient id="heartGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style={{ stopColor: `${primaryColor}`, stopOpacity: 0.8 }} />
              <stop offset="45%" style={{ stopColor: `${secondaryColor}`, stopOpacity: 1 }} />
              <stop offset="100%" style={{ stopColor: `${tertiaryColor}`, stopOpacity: 1 }} />
            </linearGradient>
            <filter id="heartShadow">
              <feOffset dx="0.5" dy="0.5" />
              <feGaussianBlur stdDeviation="0.5" result="shadow1" />
              <feFlood floodColor={color} floodOpacity="0.3" />
              <feComposite in2="shadow1" operator="in" />
              <feComposite in="SourceGraphic" />
              <feDropShadow dx="0" dy="2" stdDeviation="1" floodColor={color} floodOpacity="0.4" />
            </filter>
            <linearGradient id="highlight" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style={{ stopColor: 'white', stopOpacity: 0.7 }} />
              <stop offset="100%" style={{ stopColor: 'white', stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          
          {/* Deeper shadow for more depth */}
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill={`${color}33`} // 20% opacity version of the color
            transform="translate(1, 1) scale(0.98)"
          />
          
          {/* Main heart with enhanced gradient */}
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="url(#heartGradient)"
            filter="url(#heartShadow)"
          />
          
          {/* Enhanced highlight overlay */}
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="url(#highlight)"
            transform="scale(0.95) translate(0.2, 0.2)"
          />
          
          {/* Top edge highlight for extra depth */}
          <path
            d="M7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3"
            stroke="white"
            strokeWidth="0.3"
            strokeOpacity="0.6"
            fill="none"
          />
        </svg>
      </div>
      {fullScreen && <p className="mt-4 text-purple-600 text-lg font-medium">{message}</p>}
      <style jsx global>{`
        @keyframes pulse {
          0%, 100% {
            transform: scale(1) translateY(0);
          }
          50% {
            transform: scale(1.1) translateY(-2px);
          }
        }
      `}</style>
    </div>
  );
} 