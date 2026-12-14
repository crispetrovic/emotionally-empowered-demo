import logger from '@/utils/logger';

interface AuditEvent {
  event: string;
  userId: string;
  timestamp: string;
  metadata: Record<string, unknown>;
}

export async function logAuthEvent(
  event: string,
  userId: string,
  metadata: Record<string, unknown>
) {
  const auditEvent: AuditEvent = {
    event,
    userId,
    timestamp: new Date().toISOString(),
    metadata: {
      ...metadata,
      userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'server',
    },
  };

  try {
    // Simple client-side logging - for security critical events,
    // the server-side API endpoints handle proper validation
    const response = await fetch('/api/audit/log', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(auditEvent),
    });

    if (!response.ok) {
      logger.error('Failed to log audit event:', new Error(`Failed to log audit event: ${event}`));
    }
  } catch (error) {
    // Just log to console instead of triggering error flows
    logger.warn('Non-critical error logging audit event:', event);
  }
} 