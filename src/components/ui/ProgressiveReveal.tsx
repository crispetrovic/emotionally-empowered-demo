'use client';

import React, { useState, useEffect, ReactNode, useRef } from 'react';

interface ProgressiveRevealProps {
  children: ReactNode[];
  chunkSize?: number;
  initialChunksVisible?: number;
  scrollThreshold?: number;
}

export default function ProgressiveReveal({
  children,
  chunkSize = 1,
  initialChunksVisible = 1,
  scrollThreshold = 100
}: ProgressiveRevealProps) {
  const [visibleChunks, setVisibleChunks] = useState(initialChunksVisible);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Group elements into chunks of specified size
  const chunks = React.Children.toArray(children).reduce<ReactNode[][]>(
    (result, child, index) => {
      const chunkIndex = Math.floor(index / chunkSize);
      if (!result[chunkIndex]) {
        result[chunkIndex] = [];
      }
      result[chunkIndex].push(child);
      return result;
    },
    []
  );
  
  useEffect(() => {
    const checkScroll = () => {
      if (!containerRef.current) return;
      
      const container = containerRef.current;
      const { bottom } = container.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      
      // If we're near the bottom of the currently visible content
      if (bottom - windowHeight - scrollThreshold <= 0) {
        // Reveal more content
        setVisibleChunks(prev => Math.min(prev + 1, chunks.length));
      }
    };
    
    // Check initial scroll position (for cases where content is already scrolled)
    checkScroll();
    
    // Add scroll event listener
    window.addEventListener('scroll', checkScroll);
    
    return () => {
      window.removeEventListener('scroll', checkScroll);
    };
  }, [chunks.length, scrollThreshold]);
  
  return (
    <div ref={containerRef}>
      {chunks.slice(0, visibleChunks).map((chunk, index) => (
        <div key={index} className={`transition-opacity duration-500 ease-in-out ${index === visibleChunks - 1 ? 'animate-fadeIn' : ''}`}>
          {chunk}
        </div>
      ))}
      
      {visibleChunks < chunks.length && (
        <div className="flex justify-center my-4 animate-pulse">
          <div className="flex flex-col items-center">
            <p className="text-sm text-gray-500 mb-2">Scroll to continue reading</p>
            <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
} 