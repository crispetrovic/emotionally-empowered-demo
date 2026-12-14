/**
 * Utility functions for input sanitization
 */
export const sanitizeInput = {
  /**
   * Sanitizes search query input
   * - Trims whitespace
   * - Limits length to 100 characters
   * - Removes potential XSS characters
   */
  searchQuery: (query: string): string => {
    if (!query) return '';
    return query
      .trim()
      .slice(0, 100)
      .replace(/[<>]/g, '');
  },

  /**
   * Sanitizes description text input
   * - Trims whitespace
   * - Limits length to 1000 characters
   * - Removes potential XSS characters and script tags
   * - Preserves spaces within the text
   */
  description: (text: string): string => {
    if (!text) return '';
    return text
      .trim()
      .slice(0, 1000)
      // Remove script tags and their content
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      // Remove any remaining HTML tags
      .replace(/<[^>]*>/g, '')
      // Remove any remaining angle brackets
      .replace(/[<>]/g, '')
      // Normalize multiple spaces to single space
      .replace(/\s+/g, ' ');
  }
}; 