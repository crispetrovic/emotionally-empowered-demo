import { useEffect } from 'react';
import logger from '@/utils/logger';

const CHANNEL_NAME = 'auth_state_channel';

export type AuthEvent = {
  type: 'SIGN_OUT' | 'SIGN_IN' | 'SESSION_EXPIRED';
  timestamp: number;
};

class CrossTabAuthManager {
  private channel: BroadcastChannel | null = null;
  private listeners: Set<(event: AuthEvent) => void> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (event) => {
          this.notifyListeners(event.data);
        };
      } catch (error) {
        logger.error('[CrossTabAuth] Failed to create BroadcastChannel:', error instanceof Error ? error : new Error(String(error)));
      }
    }
  }

  private notifyListeners(event: AuthEvent) {
    this.listeners.forEach(listener => listener(event));
  }

  subscribe(listener: (event: AuthEvent) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  broadcast(eventType: AuthEvent['type']) {
    const event: AuthEvent = {
      type: eventType,
      timestamp: Date.now()
    };

    if (this.channel) {
      try {
        this.channel.postMessage(event);
      } catch (error) {
        logger.error('[CrossTabAuth] Failed to broadcast message:', error instanceof Error ? error : new Error(String(error)));
      }
    }
    // Also notify listeners in current tab
    this.notifyListeners(event);
  }

  signOut() {
    this.broadcast('SIGN_OUT');
  }

  signIn() {
    this.broadcast('SIGN_IN');
  }

  sessionExpired() {
    this.broadcast('SESSION_EXPIRED');
  }

  cleanup() {
    if (this.channel) {
      try {
        this.channel.close();
      } catch (error) {
        logger.error('[CrossTabAuth] Failed to close channel:', error instanceof Error ? error : new Error(String(error)));
      }
      this.channel = null;
    }
    this.listeners.clear();
  }
}

// Create a singleton instance
let crossTabAuthManagerInstance: CrossTabAuthManager | null = null;

// Export a function to get the instance
export function getCrossTabAuthManager() {
  if (typeof window === 'undefined') {
    return null;
  }
  
  if (!crossTabAuthManagerInstance) {
    crossTabAuthManagerInstance = new CrossTabAuthManager();
  }
  
  return crossTabAuthManagerInstance;
}

// Export the singleton instance for backward compatibility
export const crossTabAuthManager = typeof window !== 'undefined' 
  ? getCrossTabAuthManager()
  : null;

// React hook for components
export function useCrossTabAuth(onAuthEvent: (event: AuthEvent) => void) {
  useEffect(() => {
    const manager = getCrossTabAuthManager();
    if (!manager) return;

    return manager.subscribe(onAuthEvent);
  }, [onAuthEvent]);
} 