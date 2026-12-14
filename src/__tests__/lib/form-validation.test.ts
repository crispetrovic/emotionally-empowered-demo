import {
  validateRequired,
  validateMinLength,
  validateMaxLength,
  validateEmail,
  validatePassword,
  validatePastDate,
  validateFutureDate,
  validateNumberRange,
  validateField
} from '@/lib/form-validation';

describe('Form Validation Functions', () => {
  describe('validateRequired', () => {
    test('returns error message for empty string', () => {
      expect(validateRequired('')).toBe('This field is required');
    });

    test('returns error message for whitespace-only string', () => {
      expect(validateRequired('   ')).toBe('This field is required');
    });

    test('returns empty string for non-empty string', () => {
      expect(validateRequired('test')).toBe('');
    });
  });

  describe('validateMinLength', () => {
    test('returns error message when string is too short', () => {
      expect(validateMinLength('abc', 5)).toBe('Must be at least 5 characters');
    });

    test('returns empty string when string is exactly the minimum length', () => {
      expect(validateMinLength('12345', 5)).toBe('');
    });

    test('returns empty string when string is longer than minimum length', () => {
      expect(validateMinLength('123456', 5)).toBe('');
    });

    test('trims string before checking length', () => {
      expect(validateMinLength('   12   ', 5)).toBe('Must be at least 5 characters');
      expect(validateMinLength('   12345   ', 5)).toBe('');
    });
  });

  describe('validateMaxLength', () => {
    test('returns error message when string exceeds maximum length', () => {
      expect(validateMaxLength('abcdef', 5)).toBe('Cannot exceed 5 characters');
    });

    test('returns empty string when string is exactly the maximum length', () => {
      expect(validateMaxLength('12345', 5)).toBe('');
    });

    test('returns empty string when string is shorter than maximum length', () => {
      expect(validateMaxLength('1234', 5)).toBe('');
    });

    test('does not trim string before checking length', () => {
      expect(validateMaxLength('   12345   ', 5)).toBe('Cannot exceed 5 characters');
    });
  });

  describe('validateEmail', () => {
    test('returns empty string for empty input', () => {
      expect(validateEmail('')).toBe('');
    });

    test('returns error message for invalid emails', () => {
      const invalidEmails = [
        'plainaddress',
        '#@%^%#$@#$@#.com',
        '@example.com',
        'email.example.com',
        'email@example@example.com',
        'email@example',
        'email@example.',
      ];

      invalidEmails.forEach(email => {
        expect(validateEmail(email)).toBe('Please enter a valid email address');
      });
    });

    test('returns empty string for valid emails', () => {
      const validEmails = [
        'email@example.com',
        'email@example.co.uk',
        'firstname.lastname@example.com',
        'firstname+lastname@example.com',
        '1234567890@example.com',
        'email@subdomain.example.com',
      ];

      validEmails.forEach(email => {
        expect(validateEmail(email)).toBe('');
      });
    });
  });

  describe('validatePassword', () => {
    test('returns empty string for empty input', () => {
      expect(validatePassword('')).toBe('');
    });

    test('returns error for password shorter than 8 characters', () => {
      expect(validatePassword('Abc1!')).toBe('Password must be at least 8 characters long');
    });

    test('returns appropriate error messages for missing requirements', () => {
      expect(validatePassword('abcdefgh')).toBe('Password must include an uppercase letter, a number, a special character');
      expect(validatePassword('ABCDEFGH')).toBe('Password must include a lowercase letter, a number, a special character');
      expect(validatePassword('abcdEFGH')).toBe('Password must include a number, a special character');
      expect(validatePassword('abcd1234')).toBe('Password must include an uppercase letter, a special character');
      expect(validatePassword('abcd!@#$')).toBe('Password must include an uppercase letter, a number');
    });

    test('returns empty string for strong passwords', () => {
      const strongPasswords = [
        'Abcde123!',
        'P@ssw0rd',
        'C0mplex!ty',
        'Sec$re123'
      ];

      strongPasswords.forEach(password => {
        expect(validatePassword(password)).toBe('');
      });
    });
  });

  describe('validatePastDate', () => {
    beforeEach(() => {
      // Set fixed current date for testing (2023-01-15)
      jest.useFakeTimers().setSystemTime(new Date('2023-01-15T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('returns empty string for empty input', () => {
      expect(validatePastDate('')).toBe('');
    });

    test('returns error for invalid date format', () => {
      expect(validatePastDate('not-a-date')).toBe('Please enter a valid date');
    });

    test('returns error for future dates', () => {
      expect(validatePastDate('2023-02-15')).toBe('Date must be in the past');
    });

    test('returns empty string for past dates', () => {
      expect(validatePastDate('2023-01-14')).toBe('');
      expect(validatePastDate('2022-12-31')).toBe('');
      expect(validatePastDate('2020-06-15')).toBe('');
    });
  });

  describe('validateFutureDate', () => {
    beforeEach(() => {
      // Set fixed current date for testing (2023-01-15)
      jest.useFakeTimers().setSystemTime(new Date('2023-01-15T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('returns empty string for empty input', () => {
      expect(validateFutureDate('')).toBe('');
    });

    test('returns error for invalid date format', () => {
      expect(validateFutureDate('not-a-date')).toBe('Please enter a valid date');
    });

    test('returns error for past dates', () => {
      expect(validateFutureDate('2023-01-14')).toBe('Date must be in the future');
    });

    test('returns empty string for future dates', () => {
      expect(validateFutureDate('2023-01-16')).toBe('');
      expect(validateFutureDate('2023-02-01')).toBe('');
      expect(validateFutureDate('2024-01-15')).toBe('');
    });
  });

  describe('validateNumberRange', () => {
    test('returns error for non-numeric input', () => {
      expect(validateNumberRange(NaN, 1, 10)).toBe('Please enter a valid number');
    });

    test('returns error when number is below minimum', () => {
      expect(validateNumberRange(0, 1, 10)).toBe('Value must be at least 1');
    });

    test('returns error when number exceeds maximum', () => {
      expect(validateNumberRange(11, 1, 10)).toBe('Value cannot exceed 10');
    });

    test('returns empty string when number is within range', () => {
      expect(validateNumberRange(1, 1, 10)).toBe('');
      expect(validateNumberRange(5, 1, 10)).toBe('');
      expect(validateNumberRange(10, 1, 10)).toBe('');
    });
  });

  describe('validateField', () => {
    test('returns empty string when all validations pass', () => {
      const validations = [
        (value: string) => value.includes('a') ? '' : 'Must include a',
        (value: string) => value.includes('b') ? '' : 'Must include b'
      ];

      expect(validateField('abc', validations)).toBe('');
    });

    test('returns first error when a validation fails', () => {
      const validations = [
        (value: string) => value.includes('a') ? '' : 'Must include a',
        (value: string) => value.includes('b') ? '' : 'Must include b',
        (value: string) => value.includes('c') ? '' : 'Must include c'
      ];

      expect(validateField('ac', validations)).toBe('Must include b');
    });

    test('validates in order and returns first error', () => {
      const validations = [
        (value: string) => value.includes('a') ? '' : 'Must include a',
        (value: string) => value.includes('b') ? '' : 'Must include b',
        (value: string) => value.includes('c') ? '' : 'Must include c'
      ];

      expect(validateField('', validations)).toBe('Must include a');
    });
  });
}); 