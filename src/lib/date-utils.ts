import { format, parseISO, isValid, differenceInDays } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';

/**
 * Formats a date string to a readable format
 * @param dateString ISO date string
 * @param formatString Format to display the date (default: 'MMM d, yyyy')
 * @returns Formatted date string
 */
export function formatDate(dateString: string, formatString: string = 'MMM d, yyyy'): string {
  try {
    const date = parseISO(dateString);
    if (!isValid(date)) {
      throw new Error('Invalid date');
    }
    return format(date, formatString);
  } catch (error) {
    console.error('Error formatting date:', error instanceof Error ? error : new Error(String(error)));
    return 'Invalid date';
  }
}

/**
 * Formats a date string to a readable format with timezone
 * @param dateString ISO date string
 * @param timezone User's timezone
 * @param formatString Format to display the date (default: 'MMM d, yyyy h:mm a')
 * @returns Formatted date string with timezone
 */
export function formatDateWithTimezone(
  dateString: string, 
  timezone: string, 
  formatString: string = 'MMM d, yyyy h:mm a'
): string {
  try {
    const date = parseISO(dateString);
    if (!isValid(date)) {
      throw new Error('Invalid date');
    }
    return formatInTimeZone(date, timezone, formatString);
  } catch (error) {
    console.error('Error formatting date with timezone:', error instanceof Error ? error : new Error(String(error)));
    return 'Invalid date';
  }
}

/**
 * Validates if a date is within a specified range
 * @param dateString ISO date string to check
 * @param startDateString ISO start date string (optional)
 * @param endDateString ISO end date string (optional)
 * @returns Boolean indicating if date is within range
 */
export function isDateInRange(
  dateString: string, 
  startDateString?: string, 
  endDateString?: string
): boolean {
  try {
    const date = parseISO(dateString);
    
    if (!isValid(date)) {
      return false;
    }
    
    if (startDateString) {
      const startDate = parseISO(startDateString);
      if (isValid(startDate) && date < startDate) {
        return false;
      }
    }
    
    if (endDateString) {
      const endDate = parseISO(endDateString);
      if (isValid(endDate) && date > endDate) {
        return false;
      }
    }
    
    return true;
  } catch (error) {
    console.error('Error checking date range:', error instanceof Error ? error : new Error(String(error)));
    return false;
  }
}

/**
 * Checks if a date is recent (within specified days)
 * @param dateString ISO date string
 * @param days Number of days to consider recent (default: 7)
 * @returns Boolean indicating if date is recent
 */
export function isDateRecent(dateString: string, days: number = 7): boolean {
  try {
    const date = parseISO(dateString);
    if (!isValid(date)) {
      return false;
    }
    
    const now = new Date();
    const diff = differenceInDays(now, date);
    return diff <= days;
  } catch (error) {
    console.error('Error checking if date is recent:', error instanceof Error ? error : new Error(String(error)));
    return false;
  }
}

/**
 * Gets the user's timezone
 * @returns User's timezone string
 */
export function getUserTimezone(): string {
  try {
    // First try to get from localStorage if available
    if (typeof window !== 'undefined' && window.localStorage) {
      const storedTimezone = localStorage.getItem('userTimezone');
      if (storedTimezone) {
        return storedTimezone;
      }
    }
    
    // Fall back to system timezone
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (error) {
    console.error('Error getting user timezone:', error instanceof Error ? error : new Error(String(error)));
    return 'UTC'; // Default to UTC if we can't determine timezone
  }
}

/**
 * Extracts the date portion from a timestamp in the user's timezone
 * @param timestamp ISO timestamp string
 * @param timezone User's timezone (e.g., "America/Los_Angeles")
 * @returns Date string in YYYY-MM-DD format in the user's timezone
 */
export function getDateInTimezone(timestamp: string, timezone: string | null): string {
  try {
    if (!timezone) {
      // Fallback to local timezone if no user timezone is available
      const date = parseISO(timestamp);
      return format(date, 'yyyy-MM-dd');
    }
    
    const date = parseISO(timestamp);
    return formatInTimeZone(date, timezone, 'yyyy-MM-dd');
  } catch (error) {
    console.error('Error getting date in timezone:', error instanceof Error ? error : new Error(String(error)));
    // Fallback to original timestamp date extraction
    return timestamp.split('T')[0];
  }
}

/**
 * Extracts the date portion from an entry timestamp or date field in the user's timezone
 * @param entry Entry object with timestamp and/or date field
 * @param timezone User's timezone
 * @returns Date string in YYYY-MM-DD format in the user's timezone
 */
export function getEntryDateInTimezone(
  entry: { timestamp?: string; date?: string }, 
  timezone: string | null
): string {
  try {
    let timestamp = '';
    
    if (entry.date) {
      // If date is a full ISO string, use it as timestamp
      if (typeof entry.date === 'string' && entry.date.includes('T')) {
        timestamp = entry.date;
      } else {
        // If date is just a date string, convert to ISO
        timestamp = `${entry.date}T00:00:00.000Z`;
      }
    } else if (entry.timestamp) {
      timestamp = entry.timestamp;
    } else {
      throw new Error('No timestamp or date field found in entry');
    }
    
    return getDateInTimezone(timestamp, timezone);
  } catch (error) {
    console.error('Error getting entry date in timezone:', error instanceof Error ? error : new Error(String(error)));
    // Fallback to original logic
    if (entry.date) {
      return typeof entry.date === 'string' && entry.date.includes('T') 
        ? entry.date.split('T')[0] 
        : String(entry.date);
    } else if (entry.timestamp) {
      return typeof entry.timestamp === 'string' && entry.timestamp.includes('T')
        ? entry.timestamp.split('T')[0]
        : String(entry.timestamp);
    }
    return '';
  }
}

/**
 * Gets today's date in the user's timezone as YYYY-MM-DD format
 * @param timezone User's timezone (e.g., "America/Denver")
 * @returns Date string in YYYY-MM-DD format in the user's timezone
 */
export function getTodayInTimezone(timezone: string | null): string {
  try {
    const now = new Date();
    
    if (!timezone) {
      // Fallback to local timezone if no user timezone is available
      return format(now, 'yyyy-MM-dd');
    }
    
    return formatInTimeZone(now, timezone, 'yyyy-MM-dd');
  } catch (error) {
    console.error('Error getting today in timezone:', error instanceof Error ? error : new Error(String(error)));
    // Fallback to UTC date
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * Gets the user's timezone from localStorage or API
 * @returns Promise<string | null> User's timezone string
 */
export async function fetchUserTimezone(): Promise<string | null> {
  try {
    // First try localStorage
    if (typeof window !== 'undefined' && window.localStorage) {
      const storedTimezone = localStorage.getItem('userTimezone');
      if (storedTimezone) {
        return storedTimezone;
      }
    }
    
    // Try API endpoint
    const response = await fetch('/api/user/timezone');
    if (response.ok) {
      const data = await response.json();
      if (data.timezone) {
        // Store in localStorage for future use
        if (typeof window !== 'undefined' && window.localStorage) {
          localStorage.setItem('userTimezone', data.timezone);
        }
        return data.timezone;
      }
    }
    
    // Fallback to system timezone
    if (typeof window !== 'undefined') {
      const systemTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return systemTimezone;
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching user timezone:', error instanceof Error ? error : new Error(String(error)));
    
    // Final fallback to system timezone
    if (typeof window !== 'undefined') {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch {
        return null;
      }
    }
    
    return null;
  }
} 