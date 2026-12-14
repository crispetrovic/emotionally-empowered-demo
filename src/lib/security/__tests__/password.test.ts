import { validatePassword } from '../password';

describe('Password Validation', () => {
  it('accepts a valid password', () => {
    const result = validatePassword('ValidP@ssw0rd');
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('requires minimum length', () => {
    const result = validatePassword('Short1@a');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Password must be at least 12 characters long');
  });

  it('requires uppercase letter', () => {
    const result = validatePassword('validp@ssw0rd');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Password must contain at least one uppercase letter');
  });

  it('requires lowercase letter', () => {
    const result = validatePassword('VALIDP@SSW0RD');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Password must contain at least one lowercase letter');
  });

  it('requires number', () => {
    const result = validatePassword('ValidP@ssword');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Password must contain at least one number');
  });

  it('requires special character', () => {
    const result = validatePassword('ValidPassword0');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Password must contain at least one special character (!@#$%^&*)');
  });

  it('returns multiple errors for invalid password', () => {
    const result = validatePassword('weak');
    expect(result.isValid).toBe(false);
    expect(result.errors).toHaveLength(4);
    expect(result.errors).not.toContain('Password must contain at least one lowercase letter');
  });
}); 