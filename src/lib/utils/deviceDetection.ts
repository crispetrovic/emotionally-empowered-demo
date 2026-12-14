'use client';

/**
 * Device detection utility functions
 */

/**
 * Detects if the current device is a mobile platform
 * @returns boolean True if the current device is a mobile platform
 */
export const isMobilePlatform = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
};

/**
 * Detects if the current device is using iOS
 * @returns boolean True if the current device is using iOS
 */
export const isIOSPlatform = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /iPad|iPhone|iPod/i.test(navigator.userAgent) && 
    !('MSStream' in window);
};

/**
 * Detects if the current browser is Safari
 * @returns boolean True if the current browser is Safari
 */
export const isSafari = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /Safari/i.test(navigator.userAgent) && !/Chrome/i.test(navigator.userAgent);
}; 