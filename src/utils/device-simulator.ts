/**
 * Device Simulator Utility
 * 
 * Provides tools to simulate different device types for development and testing.
 * This is particularly useful for testing Mobile SSO optimizations.
 */

// Common mobile User Agent strings
const MOBILE_USER_AGENTS = {
  IPHONE: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1',
  ANDROID: 'Mozilla/5.0 (Linux; Android 12; SM-G998B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/96.0.4664.93 Mobile Safari/537.36',
  IPAD: 'Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1',
  DESKTOP: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/96.0.4664.110 Safari/537.36',
};

/**
 * Simulate a specific device type by overriding the User Agent
 * Note: This should only be used in development mode
 */
export function simulateDevice(deviceType: keyof typeof MOBILE_USER_AGENTS): void {
  if (process.env.NODE_ENV !== 'development') {
    console.warn('Device simulation should only be used in development mode');
    return;
  }
  
  if (typeof window === 'undefined') return;
  
  try {
    // Store original navigator for restoration
    if (!window._originalNavigator) {
      window._originalNavigator = window.navigator;
    }
    
    // Override the userAgent
    const targetUserAgent = MOBILE_USER_AGENTS[deviceType];
    if (!targetUserAgent) {
      console.error(`Unknown device type: ${deviceType}`);
      return;
    }
    
    // Create a proxy for navigator to override userAgent
    Object.defineProperty(window, 'navigator', {
      value: new Proxy(window._originalNavigator, {
        get: (target, prop) => {
          if (prop === 'userAgent') {
            return targetUserAgent;
          }
          return Reflect.get(target, prop);
        }
      }),
      configurable: true
    });
    
    console.log(`✅ Simulating device: ${deviceType}`);
    console.log(`📱 User Agent: ${targetUserAgent}`);
  } catch (error) {
    console.error('Error simulating device:', error);
  }
}

/**
 * Reset device simulation to the original device
 */
export function resetDeviceSimulation(): void {
  if (typeof window === 'undefined') return;
  
  try {
    if (window._originalNavigator) {
      Object.defineProperty(window, 'navigator', {
        value: window._originalNavigator,
        configurable: true
      });
      delete window._originalNavigator;
      console.log('✅ Reset to original device');
    }
  } catch (error) {
    console.error('Error resetting device simulation:', error);
  }
}

// Augment the Window interface
declare global {
  interface Window {
    _originalNavigator?: Navigator;
    simulateDevice: (deviceType: keyof typeof MOBILE_USER_AGENTS) => void;
    resetDeviceSimulation: () => void;
  }
}

// Add helper methods to window object for easy console access
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  window.simulateDevice = simulateDevice;
  window.resetDeviceSimulation = resetDeviceSimulation;
}

export default {
  simulateDevice,
  resetDeviceSimulation,
  MOBILE_USER_AGENTS
}; 