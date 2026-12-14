/**
 * Session Store for Secure Token Management
 * For backward compatibility with session-based authentication
 */

// [2024-06-09] Refactored all direct console.* calls to use logger utility per LOGGINGPOLICY.md for consistent, environment-aware logging.
import logger from '@/utils/logger';

// In-memory storage for development; in production this would use Redis or similar
const TOKEN_SESSIONS: Record<string, TokenSession> = {};

// Default session expiration time (5 minutes)
const SESSION_EXPIRATION_MS = 5 * 60 * 1000;

// Session cleanup interval (every 15 minutes)
const CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

export interface TokenSession {
  sessionId: string;
  token: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
  ipAddress?: string;
}

/**
 * Generates a random session ID
 */
function generateSessionId(): string {
  // Generate a random UUID-like string
  return 'sess_' + Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15) + 
         Date.now().toString(36);
}

/**
 * Creates a new token session and returns the session ID
 */
export function createSession(
  token: string,
  userId: string,
  ipAddress?: string,
  expirationMs: number = SESSION_EXPIRATION_MS
): string {
  const sessionId = generateSessionId();
  const now = Date.now();
  
  const session: TokenSession = {
    sessionId,
    token,
    userId,
    createdAt: now,
    expiresAt: now + expirationMs,
    ipAddress
  };
  
  TOKEN_SESSIONS[sessionId] = session;
  
  // Log session creation if we're in a server environment
  if (typeof window === 'undefined') {
    logger.debug(`[SESSION] Created session ${sessionId} for user ${userId} (expires in ${expirationMs}ms)`);
  }
  
  return sessionId;
}

/**
 * Retrieves and removes a session by ID (one-time use)
 */
export function retrieveSession(sessionId: string): TokenSession | null {
  const session = TOKEN_SESSIONS[sessionId];
  
  if (!session) {
    if (typeof window === 'undefined') {
      logger.debug(`[SESSION] Session not found: ${sessionId}`);
    }
    return null;
  }
  
  // Check if session has expired
  if (Date.now() > session.expiresAt) {
    if (typeof window === 'undefined') {
      logger.debug(`[SESSION] Session expired: ${sessionId}`);
    }
    delete TOKEN_SESSIONS[sessionId];
    return null;
  }
  
  // Remove session after retrieval (one-time use)
  delete TOKEN_SESSIONS[sessionId];
  
  if (typeof window === 'undefined') {
    logger.debug(`[SESSION] Retrieved and removed session ${sessionId} for user ${session.userId}`);
  }
  
  return session;
}

/**
 * Cleans up expired sessions
 */
export function cleanExpiredSessions(): void {
  const now = Date.now();
  let expiredCount = 0;
  
  Object.keys(TOKEN_SESSIONS).forEach(sessionId => {
    if (TOKEN_SESSIONS[sessionId].expiresAt < now) {
      delete TOKEN_SESSIONS[sessionId];
      expiredCount++;
    }
  });
  
  if (typeof window === 'undefined' && expiredCount > 0) {
    logger.debug(`[SESSION] Cleaned up ${expiredCount} expired sessions`);
  }
}

/**
 * Gets current session count (for diagnostics)
 */
export function getSessionCount(): number {
  return Object.keys(TOKEN_SESSIONS).length;
}

// Set up automatic cleanup if in a server environment
if (typeof window === 'undefined') {
  // Only set up interval if we're running in a server environment
  const intervalId = setInterval(cleanExpiredSessions, CLEANUP_INTERVAL_MS);
  
  // Ensure the interval doesn't prevent the process from exiting
  if (intervalId && typeof intervalId === 'object' && 'unref' in intervalId) {
    intervalId.unref();
  }
  
  logger.debug(`[SESSION] Initialized session store with ${SESSION_EXPIRATION_MS/1000}s expiration and ${CLEANUP_INTERVAL_MS/1000}s cleanup interval`);
} 