'use client';

import React, { useState, useEffect, useRef } from 'react';
import { formatDistanceToNow } from 'date-fns';

interface CountdownTimerProps {
  initialMinutes: number;
  onComplete?: () => void;
  onStart?: () => void;
  disabled?: boolean;
}

export default function CountdownTimer({ 
  initialMinutes, 
  onComplete, 
  onStart,
  disabled = false 
}: CountdownTimerProps) {
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(initialMinutes * 60);
  const [isPulsing, setIsPulsing] = useState(true);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Reset timer state when initialMinutes changes
  useEffect(() => {
    setTimeLeft(initialMinutes * 60);
    setIsActive(false);
    setIsPaused(false);
    setIsPulsing(true);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, [initialMinutes]);

  // Format seconds into MM:SS
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle timer start
  const startTimer = () => {
    if (!isActive) {
      setIsActive(true);
      setIsPaused(false);
      setIsPulsing(false);
      // Safely call onStart if provided
      if (typeof onStart === 'function') {
        try {
          onStart();
        } catch (error) {
          console.error('Error in timer start callback:', error);
        }
      }
    }
  };

  // Handle timer pause/resume
  const togglePause = () => {
    setIsPaused(!isPaused);
    if (isPaused) {
      console.log('Timer resumed');
    } else {
      console.log('Timer paused');
    }
  };

  // Reset timer
  const resetTimer = () => {
    setIsActive(false);
    setIsPaused(false);
    setTimeLeft(initialMinutes * 60);
    setIsPulsing(true);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Timer effect
  useEffect(() => {
    if (isActive && !isPaused && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      setIsActive(false);
      // Safely call onComplete if provided
      if (typeof onComplete === 'function') {
        try {
          onComplete();
        } catch (error) {
          console.error('Error in timer completion callback:', error);
        }
      }
    } else if (timerRef.current) {
      // Clear interval if timer is paused or not active
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, isPaused, timeLeft, onComplete]);

  // Calculate progress percentage for circular timer
  const progress = (timeLeft / (initialMinutes * 60)) * 100;
  const circumference = 2 * Math.PI * 45; // Circle circumference (2πr)
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center mt-4">
      <div 
        className={`relative w-32 h-32 ${!disabled && !isActive ? 'cursor-pointer' : ''} ${isActive ? 'bg-purple-50 dark:bg-purple-900/20' : ''} rounded-full flex items-center justify-center ${disabled ? 'opacity-50' : ''} theme-transition`}
        onClick={!disabled && !isActive ? startTimer : undefined}
      >
        {/* Pulsing background effect */}
        {isPulsing && !disabled && (
          <div className="absolute inset-0 rounded-full animate-pulse bg-purple-100 dark:bg-purple-900/30 opacity-70 theme-transition"></div>
        )}
        
        {/* Circular progress */}
        <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle 
            cx="50" 
            cy="50" 
            r="45" 
            fill="none" 
            stroke="#E9D5FF" 
            strokeWidth="6"
            className="dark:stroke-purple-900/30 theme-transition"
          />
          <circle 
            cx="50" 
            cy="50" 
            r="45" 
            fill="none" 
            stroke={disabled ? "#D1D5DB" : "#8B5CF6"}
            strokeWidth="6"
            strokeDasharray={circumference} 
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-linear dark:stroke-purple-500 theme-transition"
          />
        </svg>
        
        {/* Timer display */}
        <div className="z-10 text-center">
          <div className={`text-2xl font-bold ${disabled ? 'text-gray-500 dark:text-gray-400' : 'text-purple-700 dark:text-purple-300'} theme-transition`}>
            {formatTime(timeLeft)}
          </div>
          {isActive && isPaused && (
            <div className="text-xs text-purple-500 dark:text-purple-400 mt-1 theme-transition">Paused</div>
          )}
        </div>
      </div>
      
      {/* Status text below timer */}
      {!isActive && timeLeft === initialMinutes * 60 && !disabled && (
        <p className="text-sm text-purple-600 dark:text-purple-400 mt-3 theme-transition">Ready when you are</p>
      )}
      
      {isActive && !isPaused && !disabled && (
        <p className="text-sm text-purple-500 dark:text-purple-400 mt-3 theme-transition">Challenge in progress</p>
      )}
      
      {/* Timer controls */}
      {isActive && !disabled && (
        <div className="flex mt-4 space-x-3">
          <button 
            onClick={togglePause}
            className="text-sm px-3 py-1 text-white bg-purple-600 hover:bg-purple-700 dark:bg-purple-700 dark:hover:bg-purple-800 rounded-md theme-transition"
          >
            {isPaused ? 'Resume' : 'Pause'}
          </button>
          
          <button 
            onClick={resetTimer}
            className="text-sm px-3 py-1 text-purple-600 dark:text-purple-400 border border-purple-600 dark:border-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-md theme-transition"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
} 