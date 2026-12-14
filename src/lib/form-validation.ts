/**
 * Validates that a value is not empty
 * @param value The value to validate
 * @returns Error message if invalid, empty string if valid
 */
export function validateRequired(value: string): string {
  return value.trim() ? '' : 'This field is required';
}

/**
 * Validates that a value is at least a certain length
 * @param value The value to validate
 * @param minLength The minimum allowed length
 * @returns Error message if invalid, empty string if valid
 */
export function validateMinLength(value: string, minLength: number): string {
  return value.trim().length >= minLength 
    ? '' 
    : `Must be at least ${minLength} characters`;
}

/**
 * Validates that a value doesn't exceed a maximum length
 * @param value The value to validate
 * @param maxLength The maximum allowed length
 * @returns Error message if invalid, empty string if valid
 */
export function validateMaxLength(value: string, maxLength: number): string {
  return value.length <= maxLength 
    ? '' 
    : `Cannot exceed ${maxLength} characters`;
}

/**
 * Validates an email address format
 * @param email The email to validate
 * @returns Error message if invalid, empty string if valid
 */
export function validateEmail(email: string): string {
  if (!email.trim()) return '';
  
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email) ? '' : 'Please enter a valid email address';
}

/**
 * Validates a password for common security requirements
 * @param password The password to validate
 * @returns Error message if invalid, empty string if valid
 */
export function validatePassword(password: string): string {
  if (!password) return '';
  
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  if (!hasMinLength) {
    return 'Password must be at least 8 characters long';
  }
  
  let missingRequirements = [];
  if (!hasUppercase) missingRequirements.push('an uppercase letter');
  if (!hasLowercase) missingRequirements.push('a lowercase letter');
  if (!hasNumber) missingRequirements.push('a number');
  if (!hasSpecialChar) missingRequirements.push('a special character');
  
  if (missingRequirements.length > 0) {
    return `Password must include ${missingRequirements.join(', ')}`;
  }
  
  return '';
}

/**
 * Validates that a date is in the past
 * @param dateString The date string to validate
 * @returns Error message if invalid, empty string if valid
 */
export function validatePastDate(dateString: string): string {
  if (!dateString) return '';
  
  try {
    const date = new Date(dateString);
    const now = new Date();
    
    if (isNaN(date.getTime())) {
      return 'Please enter a valid date';
    }
    
    return date < now ? '' : 'Date must be in the past';
  } catch (error) {
    return 'Please enter a valid date';
  }
}

/**
 * Validates that a date is in the future
 * @param dateString The date string to validate
 * @returns Error message if invalid, empty string if valid
 */
export function validateFutureDate(dateString: string): string {
  if (!dateString) return '';
  
  try {
    const date = new Date(dateString);
    const now = new Date();
    
    if (isNaN(date.getTime())) {
      return 'Please enter a valid date';
    }
    
    return date > now ? '' : 'Date must be in the future';
  } catch (error) {
    return 'Please enter a valid date';
  }
}

/**
 * Validates a number is within a specified range
 * @param value The number to validate
 * @param min The minimum allowed value
 * @param max The maximum allowed value
 * @returns Error message if invalid, empty string if valid
 */
export function validateNumberRange(value: number, min: number, max: number): string {
  if (isNaN(value)) return 'Please enter a valid number';
  
  if (value < min) {
    return `Value must be at least ${min}`;
  }
  
  if (value > max) {
    return `Value cannot exceed ${max}`;
  }
  
  return '';
}

/**
 * Applies multiple validation functions and returns the first error
 * @param value The value to validate
 * @param validations Array of validation functions to apply
 * @returns The first error message, or empty string if all validations pass
 */
export function validateField<T>(
  value: T, 
  validations: Array<(value: T) => string>
): string {
  for (const validate of validations) {
    const error = validate(value);
    if (error) return error;
  }
  return '';
} 