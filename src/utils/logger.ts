/**
 * Simple logger utility for consistent logging across the application
 * [2025-06-11] Created to support timezone-aware date utilities
 * [2025-01-XX] Updated to differentiate server vs client logging
 */

interface LoggerOptions {
  context?: string;
  pathUrl?: string;
  userId?: string;
  [key: string]: any;
}

class Logger {
  private shouldLog(level: 'debug' | 'info' | 'warn' | 'error'): boolean {
    const isServer = typeof window === 'undefined';
    
    if (isServer) {
      // Server-side: Always log errors and warnings for Vercel monitoring
      // Only suppress debug/info in production
      if (level === 'error' || level === 'warn') {
        return true;
      }
      return process.env.NODE_ENV !== 'production';
    } else {
      // Client-side: Only log in development to keep browser console clean
      return process.env.NODE_ENV !== 'production';
    }
  }

  error(message: string, error?: Error | unknown, options?: LoggerOptions | undefined, userId?: string, pathUrl?: string) {
    if (!this.shouldLog('error')) return;
    
    // Skip logging if message is empty and no error provided
    if (!message && !error) return;
    
    // Handle legacy 5-parameter format: (message, error, undefined, userId, pathUrl)
    const finalOptions: LoggerOptions = {};
    
    if (options && typeof options === 'object') {
      Object.assign(finalOptions, options);
    }
    
    // If we have userId or pathUrl parameters (legacy format), add them
    if (userId) finalOptions.userId = userId;
    if (pathUrl) finalOptions.pathUrl = pathUrl;
    
    const logData: any = {
      level: 'error',
      message: message || 'Unknown error',
      ...finalOptions,
      timestamp: new Date().toISOString()
    };
    
    if (error) {
      logData.error = error instanceof Error ? error.message : String(error);
      if (error instanceof Error) {
        logData.stack = error.stack;
      }
    }
    
    console.error('[LOGGER]', logData);
  }

  warn(message: string, options?: LoggerOptions) {
    if (!this.shouldLog('warn')) return;
    
    const logData = {
      level: 'warn',
      message,
      ...options,
      timestamp: new Date().toISOString()
    };
    
    console.warn('[LOGGER]', logData);
  }

  info(message: string, options?: LoggerOptions) {
    if (!this.shouldLog('info')) return;
    
    const logData = {
      level: 'info',
      message,
      ...options,
      timestamp: new Date().toISOString()
    };
    
    console.info('[LOGGER]', logData);
  }

  debug(message: string, options?: LoggerOptions) {
    if (!this.shouldLog('debug')) return;
    
    const logData = {
      level: 'debug',
      message,
      ...options,
      timestamp: new Date().toISOString()
    };
    
    console.debug('[LOGGER]', logData);
  }
}

const logger = new Logger();
export default logger; 