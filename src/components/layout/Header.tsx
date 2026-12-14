'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { IoSettingsOutline } from 'react-icons/io5';
import { IoMdBulb } from 'react-icons/io';
import { useOnboarding } from '@/context/OnboardingContext';
import { useEffect, useState } from 'react';
import { ComponentType } from 'react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import logger from '@/utils/logger';

interface HeaderProps {
  showBack?: boolean;
}

const SettingsIcon = IoSettingsOutline as ComponentType<{ className?: string }>;
const BulbIcon = IoMdBulb as ComponentType<{ className?: string }>;

export default function Header({ showBack = false }: HeaderProps) {
  const { user } = useAuth();
  const { 
    startTour, 
    availableTourForCurrentPage, 
    currentTourId,
    hasCompletedOnboarding,
    isLoading 
  } = useOnboarding();
  const [showBulb, setShowBulb] = useState(false);

  // Handle lightbulb visibility
  useEffect(() => {
    if (isLoading || !user) {
      setShowBulb(false);
      return;
    }

    const shouldShow = Boolean(
      availableTourForCurrentPage && 
      !currentTourId &&
      !hasCompletedOnboarding
    );
    
    logger.debug('Lightbulb visibility check:', {
      isLoading,
      availableTourForCurrentPage,
      currentTourId,
      hasCompletedOnboarding,
      shouldShow
    });
    
    setShowBulb(shouldShow);
  }, [
    availableTourForCurrentPage, 
    currentTourId, 
    isLoading, 
    user,
    hasCompletedOnboarding
  ]);

  const handleStartTour = () => {
    logger.debug('Attempting to start tour:', {
      availableTourForCurrentPage,
      isLoading,
      user: !!user
    });

    if (!availableTourForCurrentPage || isLoading || !user) {
      logger.debug('Cannot start tour - conditions not met');
      return;
    }
    
    // Hide the bulb immediately to prevent double-clicks
    setShowBulb(false);
    
    // Small delay to ensure UI is ready
    setTimeout(() => {
      logger.debug('Starting tour', { tour: availableTourForCurrentPage });
      startTour(availableTourForCurrentPage);
    }, 100);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white dark:bg-dark-bg shadow-sm dark:shadow-md theme-transition border-b border-gray-100 dark:border-dark-border">
      <div className="flex items-center justify-between px-4 h-20 relative">
        <div className="flex items-center">
          <Link href="/home" className="flex items-center">
            <div className="relative" style={{ marginLeft: '-24px', marginTop: '45px' }}>
              <Image
                src="/images/ee-logo.svg"
                alt="Emotionally Empowered"
                width={192}
                height={192}
                className="h-28 w-28 sm:h-32 sm:w-32"
                priority={true}
              />
            </div>
            <h1 className="whitespace-nowrap text-lg sm:text-xl font-semibold hidden sm:block dark:text-white theme-transition" style={{ marginLeft: '-10px' }}>
              Emotionally Empowered
            </h1>
          </Link>
        </div>
        <div className="ml-auto pr-4 flex items-center gap-4">
          {showBulb && (
            <button
              onClick={handleStartTour}
              className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
              aria-label="Start tour"
              title="Start page tour"
            >
              <BulbIcon className="h-6 w-6" />
            </button>
          )}
          <ThemeToggle />
          <Link href="/settings" className="flex items-center text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white theme-transition">
            <SettingsIcon className="h-6 w-6" />
          </Link>
        </div>
      </div>
    </header>
  );
}
