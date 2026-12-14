import { TOUR_IDS, welcomeTour, emotionsTour, lessonsTour, vibeTour, tourStyles } from '@/components/onboarding/tours';

describe('Tour Configurations', () => {
  describe('TOUR_IDS', () => {
    it('contains all required tour identifiers', () => {
      expect(TOUR_IDS).toEqual({
        WELCOME: 'welcome',
        EMOTIONS: 'emotions',
        LESSONS: 'lessons',
        VIBE: 'vibe',
      });
    });
  });

  describe('welcomeTour', () => {
    it('has correct structure and required properties', () => {
      expect(welcomeTour).toHaveProperty('id', 'welcome');
      expect(welcomeTour).toHaveProperty('steps');
      expect(Array.isArray(welcomeTour.steps)).toBe(true);
      expect(welcomeTour.steps.length).toBeGreaterThan(0);

      (welcomeTour.steps as any[]).forEach((step: any, index: number) => {
        expect(step).toHaveProperty('target');
        expect(step).toHaveProperty('content');
        expect(step).toHaveProperty('disableOverlayClose', true);
        expect(step).toHaveProperty('spotlightPadding');
        
        // First step specific properties
        if (index === 0) {
          expect(step).toHaveProperty('placement', 'center');
          expect(step).toHaveProperty('disableBeacon', true);
          expect(step).toHaveProperty('disableScrolling', true);
          expect(step).toHaveProperty('hideBackButton', true);
          expect(step).toHaveProperty('showSkipButton', true);
          expect(step).toHaveProperty('showProgress', true);
        }
        
        // Check for styles
        expect(step).toHaveProperty('styles');
        if (index > 0) {
          expect(step.styles).toHaveProperty('spotlight');
          expect(step.styles.spotlight).toHaveProperty('backgroundColor');
          expect(step.styles.spotlight).toHaveProperty('animation');
        }

        // Check for locale
        expect(step).toHaveProperty('locale');
        expect(step.locale).toHaveProperty('skip', 'Skip Tour');
      });
    });
  });

  describe('emotionsTour', () => {
    it('has correct structure and required properties', () => {
      expect(Array.isArray(emotionsTour)).toBe(true);
      expect(emotionsTour.length).toBeGreaterThan(0);

      (emotionsTour as any[]).forEach((step: any) => {
        expect(step).toHaveProperty('target');
        expect(step).toHaveProperty('content');
        expect(step).toHaveProperty('placement');
        expect(step).toHaveProperty('disableOverlayClose', true);
        expect(step).toHaveProperty('spotlightPadding');
        expect(step).toHaveProperty('locale');
      });
    });
  });

  describe('lessonsTour', () => {
    it('has correct structure and required properties', () => {
      expect(Array.isArray(lessonsTour)).toBe(true);
      expect(lessonsTour.length).toBeGreaterThan(0);

      (lessonsTour as any[]).forEach((step: any) => {
        expect(step).toHaveProperty('target');
        expect(step).toHaveProperty('content');
        expect(step).toHaveProperty('placement');
        expect(step).toHaveProperty('disableOverlayClose', true);
        expect(step).toHaveProperty('spotlightPadding');
        expect(step).toHaveProperty('locale');
      });
    });
  });

  describe('vibeTour', () => {
    it('has correct structure and required properties', () => {
      expect(Array.isArray(vibeTour)).toBe(true);
      expect(vibeTour.length).toBeGreaterThan(0);

      (vibeTour as any[]).forEach((step: any) => {
        expect(step).toHaveProperty('target');
        expect(step).toHaveProperty('content');
        expect(step).toHaveProperty('placement');
        expect(step).toHaveProperty('disableOverlayClose', true);
        expect(step).toHaveProperty('spotlightPadding');
        expect(step).toHaveProperty('locale');
      });
    });
  });

  describe('tourStyles', () => {
    it('has correct structure and required properties', () => {
      expect(tourStyles).toHaveProperty('options');
      expect(tourStyles.options).toHaveProperty('zIndex');
      expect(tourStyles.options).toHaveProperty('overlayColor');
      expect(tourStyles.options).toHaveProperty('primaryColor');

      expect(tourStyles).toHaveProperty('tooltipContainer');
      expect(tourStyles).toHaveProperty('tooltip');
      expect(tourStyles).toHaveProperty('buttonNext');
      expect(tourStyles).toHaveProperty('buttonBack');
      expect(tourStyles).toHaveProperty('buttonSkip');
      expect(tourStyles).toHaveProperty('spotlight');
    });
  });
}); 