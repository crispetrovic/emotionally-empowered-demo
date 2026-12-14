import { Step, Styles, Placement } from 'react-joyride';
import { useIsMobile } from '@/hooks/useIsMobile';

// Add type for text alignment
type TextAlign = 'left' | 'center' | 'right';

export const TOUR_IDS = {
  WELCOME: 'welcome',
  EMOTIONS: 'emotions',
  LESSONS: 'lessons',
  VIBE: 'vibe',
} as const;

const commonLocale = {
  last: "Let's go",
  next: "Next (1/5)",
  skip: "Skip Tour"
};

export const welcomeTour: { id: string; steps: Step[] } = {
  id: 'welcome',
  steps: [
    {
      target: 'body',
      content: "Welcome to Emotionally Empowered! Let's get you started on your journey to emotional empowerment.",
      placement: 'center' as const,
      disableBeacon: true,
      disableScrolling: true,
      spotlightPadding: 0,
      hideBackButton: true,
      showSkipButton: true,
      showProgress: true,
      disableOverlayClose: true,
      locale: {
        skip: "Skip Tour",
        next: "Let's Begin (1/7)"
      },
      styles: {
        spotlight: {
          backgroundColor: 'transparent',
        }
      }
    },
    {
      target: '[data-nav="home"]',
      content: 'Welcome to your emotional dashboard! This is your home base for tracking and managing your emotional empowerment journey.',
      title: 'Home Dashboard',
      placement: 'right' as const,
      offset: 15,
      disableOverlayClose: true,
      spotlightPadding: 0,
      locale: {
        next: "Next (2/7)",
        skip: "Skip Tour"
      },
      styles: {
        spotlight: {
          backgroundColor: 'transparent',
          animation: 'pulse 1.5s infinite'
        }
      }
    },
    {
      target: '[data-nav="make-entry"]',
      content: 'Create new journal entries to track and process your emotions and experiences.',
      title: 'Journal Entry',
      placement: 'right' as const,
      offset: 15,
      disableOverlayClose: true,
      spotlightPadding: 0,
      locale: {
        next: "Next (3/7)",
        skip: "Skip Tour"
      },
      styles: {
        spotlight: {
          backgroundColor: 'transparent',
          animation: 'pulse 1.5s infinite'
        }
      }
    },
    {
      target: '[data-nav="history"]',
      content: 'View your past journal entries.',
      title: 'Entry History',
      placement: 'right' as const,
      offset: 15,
      disableOverlayClose: true,
      spotlightPadding: 0,
      locale: {
        next: "Next (4/7)",
        skip: "Skip Tour"
      },
      styles: {
        spotlight: {
          backgroundColor: 'transparent',
          animation: 'pulse 1.5s infinite'
        }
      }
    },
    {
      target: '[data-nav="chart"]',
      content: 'View your emotional patterns and trends over time.',
      title: 'Charts',
      placement: 'right' as const,
      offset: 15,
      disableOverlayClose: true,
      spotlightPadding: 0,
      locale: {
        next: "Next (5/7)",
        skip: "Skip Tour"
      },
      styles: {
        spotlight: {
          backgroundColor: 'transparent',
          animation: 'pulse 1.5s infinite'
        }
      }
    },
    {
      target: '[data-nav="tools"]',
      content: 'Access helpful tools for emotional management and growth.',
      title: 'Tools',
      placement: 'right' as const,
      offset: 15,
      disableOverlayClose: true,
      spotlightPadding: 0,
      locale: {
        next: "Next (6/7)",
        skip: "Skip Tour"
      },
      styles: {
        spotlight: {
          backgroundColor: 'transparent',
          animation: 'pulse 1.5s infinite'
        }
      }
    },
    {
      target: '[data-nav="resources"]',
      content: 'Find valuable resources and guides for your emotional empowerment journey.',
      title: 'Resources',
      placement: 'right' as const,
      offset: 15,
      disableOverlayClose: true,
      spotlightPadding: 0,
      locale: {
        last: "Got it! (7/7)",
        skip: "Skip Tour"
      },
      styles: {
        spotlight: {
          backgroundColor: 'transparent',
          animation: 'pulse 1.5s infinite'
        }
      }
    }
  ]
};

export const emotionsTour: Step[] = [
  {
    target: '.emotions-container',
    content: "Welcome to your emotions dashboard! Here you can track and understand your emotional patterns.",
    placement: 'center',
    disableBeacon: true,
    disableOverlayClose: true,
    spotlightPadding: 5,
    locale: commonLocale
  },
  {
    target: '.emotion-calendar',
    content: "This calendar shows your emotional journey over time. Each day is colored based on your predominant emotion.",
    placement: 'bottom',
    offset: 15,
    disableOverlayClose: true,
    spotlightPadding: 5,
    locale: commonLocale
  },
  {
    target: '.emotion-stats',
    content: "Here you can see statistics about your emotional patterns and trends.",
    placement: 'bottom',
    offset: 15,
    disableOverlayClose: true,
    spotlightPadding: 5,
    locale: commonLocale
  },
  {
    target: '.emotion-insights',
    content: "Get personalized insights about your emotional well-being and suggestions for improvement.",
    placement: 'bottom',
    offset: 15,
    disableOverlayClose: true,
    spotlightPadding: 5,
    locale: commonLocale
  }
];

export const lessonsTour: Step[] = [
  {
    target: '.lessons-list',
    content: 'Explore our lessons to learn more about emotional intelligence and personal growth.',
    placement: 'bottom',
    offset: 15,
    disableOverlayClose: true,
    spotlightPadding: 5,
    locale: commonLocale
  },
  {
    target: '.lesson-progress',
    content: 'Track your progress through the lessons and unlock new content as you go.',
    placement: 'bottom',
    offset: 15,
    disableOverlayClose: true,
    spotlightPadding: 5,
    locale: commonLocale
  },
];

export const vibeTour: Step[] = [
  {
    target: '.vibe-selector',
    content: 'Set your daily vibe to help focus your intentions and emotional awareness.',
    placement: 'bottom',
    offset: 15,
    disableOverlayClose: true,
    spotlightPadding: 5,
    locale: commonLocale
  },
  {
    target: '.vibe-history',
    content: 'Review your past vibes to see how your intentions have evolved over time.',
    placement: 'bottom',
    offset: 15,
    disableOverlayClose: true,
    spotlightPadding: 5,
    locale: commonLocale
  },
];

export const tourStyles: Partial<Styles> = {
  options: {
    zIndex: 10000,
    overlayColor: 'rgba(0, 0, 0, 0.7)',
    primaryColor: '#7c3aed',
  },
  tooltipContainer: {
    textAlign: 'center',
    margin: '0 auto',
    width: '90%',
    maxWidth: '400px',
  },
  tooltip: {
    padding: '20px',
    borderRadius: '8px',
    backgroundColor: '#ffffff',
    color: '#1F2937',
    textAlign: 'center',
  },
  buttonNext: {
    backgroundColor: '#7c3aed',
    borderRadius: '6px',
    color: '#ffffff',
    padding: '8px 16px',
    margin: '0 auto',
  },
  buttonBack: {
    marginRight: '10px',
    color: '#7c3aed',
  },
  buttonSkip: {
    color: '#6B7280',
  },
  spotlight: {
    backgroundColor: 'transparent',
  },
  overlay: {
    mixBlendMode: 'normal',
  },
};

// Add custom CSS to ensure highlighted items appear above the tour overlay
if (typeof document !== 'undefined') {
  // Only run in browser environment
  const styleElement = document.createElement('style');
  styleElement.id = 'tour-custom-styles';
  styleElement.innerHTML = `
    /* Basic styling for highlighted nav items */
    [data-nav].tour-highlight,
    [data-nav-mobile] {
      position: relative !important;
      z-index: 10002 !important;
    }
    
    /* Style for navigation items */
    .nav-menu {
      z-index: 10001 !important;
    }
    
    /* Style for the Joyride spotlight */
    .react-joyride__spotlight {
      pointer-events: none !important;
    }
    
    /* Ensure Joyride overlay is properly positioned */
    .react-joyride__overlay {
      pointer-events: auto !important;
      z-index: 9999 !important;
    }
    
    /* Ensure tooltips appear above everything */
    .react-joyride__tooltip {
      z-index: 10003 !important;
    }
  `;
  
  // Avoid duplicating the style element
  if (!document.getElementById('tour-custom-styles')) {
    document.head.appendChild(styleElement);
  }
}

export function getWelcomeTourSteps(isMobile: boolean): Step[] {
  return welcomeTour.steps.map((step) => {
    // Check if this is a navigation-targeting step
    const isNavStep = typeof step.target === 'string' && step.target.startsWith('[data-nav="');
    const navName = isNavStep && typeof step.target === 'string' 
      ? step.target.match(/"([^"]+)"/)?.[1] 
      : undefined;
    
    // For mobile, modify tour steps specifically for mobile navigation
    if (isMobile) {
      return {
        ...step,
        // For navigation items, set the right target
        target: isNavStep && navName
          ? `[data-nav-mobile="${navName}"]`
          : step.target,
        // Always center tooltips on mobile
        placement: 'center',
        highlightNav: navName,
        disableOverlayClose: true,
        disableScrolling: true,
        styles: {
          ...step.styles,
          tooltip: {
            ...((step.styles as any)?.tooltip || {}),
            zIndex: 10003,
            // Ensure tooltip is centered horizontally
            textAlign: 'center',
            // Add margin to position it in the middle of the screen
            margin: '0 auto',
          },
          tooltipTitle: {
            textAlign: 'center',
          },
          tooltipContent: {
            textAlign: 'center',
          }
        },
      };
    }
    
    // For desktop, add highlightNav property
    if (isNavStep) {
      return {
        ...step,
        highlightNav: navName,
        disableOverlayClose: true,
        disableScrolling: true,
      };
    }
    
    // Return modified step for non-nav items
    return {
      ...step,
    };
  });
}

// Simple placeholder function for initialization (not needed anymore)
export function initSpotlightPositioning() {
  // No implementation needed
} 