import React from 'react';
import { useEffect, useState, useCallback } from 'react';
// [2025-01-06] Temporarily disabled React Joyride due to React 19 incompatibility
// import Joyride, { CallBackProps, STATUS, EVENTS, Step, ACTIONS } from 'react-joyride';
import { useOnboarding } from '@/context/OnboardingContext';
import logger from '@/utils/logger';
import { tourStyles, welcomeTour, emotionsTour, TOUR_IDS, getWelcomeTourSteps } from './tours';
import { useRouter } from 'next/navigation';

// Temporary types to replace React Joyride types
type Step = {
  target: string;
  content: string;
  title?: string;
  disableBeacon?: boolean;
  placement?: string;
};

type CallBackProps = {
  action: string;
  index: number;
  status: string;
  type: string;
  step: Step;
};

// Temporary constants
const STATUS = {
  FINISHED: 'finished',
  SKIPPED: 'skipped',
  ERROR: 'error',
  RUNNING: 'running'
};

const EVENTS = {
  STEP_AFTER: 'step:after',
  STEP_BEFORE: 'step:before',
  TOUR_END: 'tour:end'
};

const ACTIONS = {
  CLOSE: 'close',
  NEXT: 'next',
  PREV: 'prev',
  SKIP: 'skip'
};

interface TourProps {
  steps: Step[];
  run: boolean;
  onComplete?: () => void;
  onSkip?: () => void;
  continuous?: boolean;
  showSkipButton?: boolean;
  tourId?: string;
}

export const Tour: React.FC<TourProps> = ({
  steps: initialSteps,
  run,
  onComplete,
  onSkip,
  continuous = true,
  showSkipButton = true,
  tourId
}) => {
  const router = useRouter();
  const { currentTourId, completeTour } = useOnboarding();
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [shouldRun, setShouldRun] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Simple function to detect if we're on mobile
  const isMobile = typeof window !== 'undefined' ? window.innerWidth <= 768 : false;

  useEffect(() => {
    logger.debug('Tour component mounted:', {
      currentTourId,
      shouldRun,
      isCompleting,
      hasSteps: steps?.length > 0,
      currentIndex
    });
  }, [currentTourId, shouldRun, isCompleting, steps?.length, currentIndex]);

  useEffect(() => {
    if (!currentTourId || isCompleting) {
      logger.debug('Tour stopping due to completion or no tourId:', {
        currentTourId,
        isCompleting
      });
      setShouldRun(false);
      return;
    }

    let tourSteps;
    switch (currentTourId) {
      case TOUR_IDS.WELCOME:
        tourSteps = getWelcomeTourSteps(isMobile);
        break;
      case TOUR_IDS.EMOTIONS:
        tourSteps = emotionsTour;
        break;
      default:
        tourSteps = initialSteps;
    }

    if (tourSteps) {
      logger.debug('Initializing tour steps:', {
        tourId: currentTourId,
        stepCount: tourSteps.length,
        firstStepTarget: tourSteps[0]?.target,
        shouldRun: true
      });
      setSteps(tourSteps as Step[]);
      setCurrentIndex(0);
      setShouldRun(true);
    } else {
      logger.debug('No steps found for tour', { tourId: currentTourId });
      setShouldRun(false);
    }
  }, [currentTourId, isCompleting, initialSteps, isMobile]);

  // Dispatch event to highlight the current nav item
  useEffect(() => {
    if (!steps || steps.length === 0 || currentIndex < 0 || currentIndex >= steps.length) {
      // Clear highlighting when no valid step
      window.dispatchEvent(new CustomEvent('tour-highlight-nav', { 
        detail: { 
          navName: undefined,
          isMobile: isMobile 
        }
      }));
      return;
    }
    
    const currentStep = steps[currentIndex];
    const navName = (currentStep as any)?.highlightNav;
    
    // Dispatch event to navigation component
    window.dispatchEvent(new CustomEvent('tour-highlight-nav', { 
      detail: { 
        navName: navName,
        isMobile: isMobile 
      }
    }));
  }, [currentIndex, steps, isMobile]);

  const handleTourEnd = useCallback(async (action: 'skip' | 'complete' = 'complete') => {
    // Immediate console log for visibility
    console.log('Tour end initiated:', { action, currentTourId });

    logger.debug('handleTourEnd called:', {
      action,
      currentTourId,
      isCompleting,
      shouldRun,
      hasCompleteTourFunction: !!completeTour
    });

    if (!currentTourId || isCompleting) {
      console.log('Cannot end tour - invalid state:', { currentTourId, isCompleting });
      logger.debug('Cannot end tour - invalid state:', {
        currentTourId,
        isCompleting,
        action
      });
      return;
    }

    try {
      console.log('Starting tour end process...', { tourId: currentTourId, action });
      
      logger.debug('Starting tour end process:', {
        tourId: currentTourId,
        action,
        shouldRun,
        isCompleting,
        currentIndex,
        totalSteps: steps?.length
      });

      setIsCompleting(true);
      setShouldRun(false);
      
      console.log('Calling completeTour function...');
      await completeTour(currentTourId, action);
      console.log('CompleteTour function finished successfully');
      
      setCurrentIndex(0);

      console.log('Tour ended successfully:', { tourId: currentTourId, action });
      logger.debug('Tour ended successfully:', {
        tourId: currentTourId,
        action
      });

      if (action === 'complete' && onComplete) {
        onComplete();
      }
      if (action === 'skip' && onSkip) {
        onSkip();
      }
    } catch (error) {
      console.error('Error ending tour:', error);
      logger.error('Error ending tour:', {
        error,
        tourId: currentTourId,
        action,
        stack: error instanceof Error ? error.stack : undefined
      });
    }
  }, [currentTourId, completeTour, shouldRun, isCompleting, currentIndex, steps?.length, onComplete, onSkip]);

  const handleJoyrideCallback = useCallback((data: CallBackProps) => {
    const { action, index, status, type } = data;

    // Add direct console.log for immediate visibility
    console.log('Joyride callback raw data:', { action, type, status, index });

    logger.debug('Joyride callback triggered:', {
      action,
      type,
      status,
      index,
      currentIndex,
      stepsLength: steps?.length,
      isCompleting,
      currentTourId,
      hasCompleteTourFunction: !!completeTour
    });

    if (isCompleting) {
      logger.debug('Callback ignored - tour is completing');
      return;
    }

    // Handle step transitions
    if (type === EVENTS.STEP_AFTER) {
      logger.debug('Moving to next step:', {
        currentIndex: index,
        nextIndex: index + 1
      });
      setCurrentIndex(index + 1);
    }

    // Handle tour completion or skip
    if (status === STATUS.SKIPPED) {
      logger.debug('Tour skipped:', {
        status,
        currentTourId,
        isCompleting
      });
      void handleTourEnd('skip');
      return;
    }

    if (status === STATUS.FINISHED) {
      logger.debug('Tour completed:', {
        status,
        isLastStep: index === steps?.length - 1
      });
      void handleTourEnd('complete');
    }
  }, [steps?.length, handleTourEnd, isCompleting, currentIndex, currentTourId, completeTour]);

  if (!shouldRun || !steps?.length || isCompleting) {
    return null;
  }

  return (
    <>
      {/* [2025-01-06] Temporarily disabled React Joyride due to React 19 incompatibility */}
      {/* TODO: Replace with React 19 compatible tour library */}
      {run && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          background: '#333',
          color: 'white',
          padding: '10px',
          borderRadius: '5px',
          zIndex: 9999,
          fontSize: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <span>Tour temporarily disabled - React 19 compatibility pending</span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => { void handleTourEnd('skip'); }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              fontSize: '16px',
              lineHeight: 1,
              padding: 0
            }}
          >
            &times;
          </button>
        </div>
      )}
      
      {/* Mobile-specific styles for navigation visibility */}
      {isMobile && (
        <style jsx global>{`
          /* Ensure mobile navigation is visible during tour */
          .nav-menu {
            z-index: 10001 !important; 
          }
          .react-joyride__overlay {
            z-index: 9999 !important;
          }
          .react-joyride__tooltip {
            z-index: 10003 !important;
            margin: 0 auto !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            max-width: 90% !important;
            text-align: center !important;
          }
          .react-joyride__beacon {
            left: 50% !important;
            transform: translateX(-50%) !important;
          }
          .react-joyride__tooltip-container {
            text-align: center !important;
          }
          /* Force tooltip content to be centered */
          .react-joyride__tooltip-container * {
            text-align: center !important;
          }
          body {
            margin-bottom: 80px; /* Ensure enough space for navbar */
          }
        `}</style>
      )}
    </>
  );
};

export default Tour; 