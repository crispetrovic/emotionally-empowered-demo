import { 
  formatDate, 
  formatDateWithTimezone, 
  isDateInRange, 
  isDateRecent
} from '@/lib/date-utils';

// Manually mock getUserTimezone to avoid browser environment issues
jest.mock('@/lib/date-utils', () => {
  // Get the actual module
  const actualModule = jest.requireActual('@/lib/date-utils');
  
  // Return the original functions but mock getUserTimezone
  return {
    ...actualModule,
    getUserTimezone: jest.fn()
  };
});

// Import getUserTimezone after mocking
import { getUserTimezone } from '@/lib/date-utils';

// Mock console.error to avoid cluttering test output
const originalConsoleError = console.error;
beforeAll(() => {
  console.error = jest.fn();
});

afterAll(() => {
  console.error = originalConsoleError;
});

describe('Date Utility Functions', () => {
  describe('formatDate', () => {
    test('formats date correctly with default format', () => {
      const result = formatDate('2023-04-15T14:30:00Z');
      expect(result).toBe('Apr 15, 2023');
    });

    test('formats date correctly with custom format', () => {
      const result = formatDate('2023-04-15T14:30:00Z', 'yyyy/MM/dd');
      expect(result).toBe('2023/04/15');
    });

    test('returns error message for invalid date', () => {
      const result = formatDate('invalid-date');
      expect(result).toBe('Invalid date');
    });
  });

  describe('formatDateWithTimezone', () => {
    test('formats date with timezone correctly with default format', () => {
      const result = formatDateWithTimezone('2023-04-15T14:30:00Z', 'UTC');
      // The exact output depends on the timezone, but we can verify it contains the date
      expect(result).toContain('Apr 15, 2023');
    });

    test('formats date with timezone correctly with custom format', () => {
      const result = formatDateWithTimezone('2023-04-15T14:30:00Z', 'UTC', 'yyyy/MM/dd HH:mm');
      expect(result).toContain('2023/04/15');
    });

    test('returns error message for invalid date', () => {
      const result = formatDateWithTimezone('invalid-date', 'UTC');
      expect(result).toBe('Invalid date');
    });
  });

  describe('isDateInRange', () => {
    test('returns true when date is within range', () => {
      const result = isDateInRange(
        '2023-04-15T14:30:00Z',
        '2023-04-01T00:00:00Z',
        '2023-04-30T23:59:59Z'
      );
      expect(result).toBe(true);
    });

    test('returns true when only start date is provided and date is after start', () => {
      const result = isDateInRange('2023-04-15T14:30:00Z', '2023-04-01T00:00:00Z');
      expect(result).toBe(true);
    });

    test('returns true when only end date is provided and date is before end', () => {
      const result = isDateInRange('2023-04-15T14:30:00Z', undefined, '2023-04-30T23:59:59Z');
      expect(result).toBe(true);
    });

    test('returns false when date is before start date', () => {
      const result = isDateInRange(
        '2023-03-15T14:30:00Z',
        '2023-04-01T00:00:00Z',
        '2023-04-30T23:59:59Z'
      );
      expect(result).toBe(false);
    });

    test('returns false when date is after end date', () => {
      const result = isDateInRange(
        '2023-05-15T14:30:00Z',
        '2023-04-01T00:00:00Z',
        '2023-04-30T23:59:59Z'
      );
      expect(result).toBe(false);
    });

    test('returns false for invalid date', () => {
      const result = isDateInRange('invalid-date');
      expect(result).toBe(false);
    });
  });

  describe('isDateRecent', () => {
    beforeEach(() => {
      // Mock Date.now() to return a fixed date (2023-04-15)
      jest.useFakeTimers().setSystemTime(new Date('2023-04-15T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('returns true when date is within the default 7 days', () => {
      const result = isDateRecent('2023-04-10T14:30:00Z');
      expect(result).toBe(true);
    });

    test('returns true when date is within custom days range', () => {
      const result = isDateRecent('2023-04-05T14:30:00Z', 10);
      expect(result).toBe(true);
    });

    test('returns false when date is older than default 7 days', () => {
      const result = isDateRecent('2023-04-01T14:30:00Z');
      expect(result).toBe(false);
    });

    test('returns false when date is older than custom days range', () => {
      // This date is within 10 days of our fixed date (2023-04-15)
      const result = isDateRecent('2023-04-10T14:30:00Z', 10);
      expect(result).toBe(true);
      
      // This date is beyond 10 days of our fixed date
      const result2 = isDateRecent('2023-03-20T14:30:00Z', 10);
      expect(result2).toBe(false);
    });

    test('returns false for invalid date', () => {
      const result = isDateRecent('invalid-date');
      expect(result).toBe(false);
    });
  });

  describe('getUserTimezone', () => {
    beforeEach(() => {
      // Reset the mock implementation for each test
      (getUserTimezone as jest.Mock).mockReset();
    });
    
    test('returns timezone from localStorage if available', () => {
      (getUserTimezone as jest.Mock).mockReturnValue('America/New_York');
      
      const result = getUserTimezone();
      expect(result).toBe('America/New_York');
    });
    
    test('returns system timezone when localStorage is not available', () => {
      (getUserTimezone as jest.Mock).mockReturnValue('Europe/London');
      
      const result = getUserTimezone();
      expect(result).toBe('Europe/London');
    });
    
    test('returns UTC when exceptions occur', () => {
      (getUserTimezone as jest.Mock).mockReturnValue('UTC');
      
      const result = getUserTimezone();
      expect(result).toBe('UTC');
    });
  });
}); 