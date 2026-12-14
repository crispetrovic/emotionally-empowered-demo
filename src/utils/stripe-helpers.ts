/**
 * Stripe helper utilities
 * Provides functions for working with Stripe configuration in different environments
 */

/**
 * Gets the appropriate Stripe price ID based on the current environment
 * 
 * Uses environment variables:
 * - NEXT_PUBLIC_APP_ENV: 'local', 'dev', or 'production'
 * - NEXT_PUBLIC_STRIPE_PRICE_ID_LOCAL: Price ID for local development
 * - NEXT_PUBLIC_STRIPE_PRICE_ID_DEV: Price ID for dev environment
 * - NEXT_PUBLIC_STRIPE_PRICE_ID_PROD: Price ID for production environment
 * 
 * @returns The environment-appropriate Stripe price ID
 */
export function getStripePriceId(): string {
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  
  switch (env) {
    case 'production':
      return process.env.NEXT_PUBLIC_STRIPE_PRICE_ID_PROD || '';
    case 'dev':
      return process.env.NEXT_PUBLIC_STRIPE_PRICE_ID_DEV || '';
    case 'local':
    default:
      return process.env.NEXT_PUBLIC_STRIPE_PRICE_ID_LOCAL || '';
  }
}

/**
 * Gets the appropriate Stripe secret key based on the current environment
 * 
 * Uses environment variables:
 * - NEXT_PUBLIC_APP_ENV: 'local', 'dev', or 'production'
 * - STRIPE_SECRET_KEY_LOCAL: Secret key for local development
 * - STRIPE_SECRET_KEY_DEV: Secret key for dev environment
 * - STRIPE_SECRET_KEY_PROD: Secret key for production environment
 * 
 * @returns The environment-appropriate Stripe secret key
 */
export function getStripeSecretKey(): string {
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  
  switch (env) {
    case 'production':
      return process.env.STRIPE_SECRET_KEY_PROD || process.env.STRIPE_SECRET_KEY || '';
    case 'dev':
      return process.env.STRIPE_SECRET_KEY_DEV || process.env.STRIPE_SECRET_KEY || '';
    case 'local':
    default:
      return process.env.STRIPE_SECRET_KEY_LOCAL || process.env.STRIPE_SECRET_KEY || '';
  }
}

/**
 * Gets the appropriate Stripe webhook secret based on the current environment
 * 
 * Uses environment variables:
 * - NEXT_PUBLIC_APP_ENV: 'local', 'dev', or 'production'
 * - STRIPE_WEBHOOK_SECRET_LOCAL: Webhook secret for local development
 * - STRIPE_WEBHOOK_SECRET_DEV: Webhook secret for dev environment
 * - STRIPE_WEBHOOK_SECRET_PROD: Webhook secret for production environment
 * 
 * @returns The environment-appropriate Stripe webhook secret
 */
export function getStripeWebhookSecret(): string {
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  
  switch (env) {
    case 'production':
      return process.env.STRIPE_WEBHOOK_SECRET_PROD || process.env.STRIPE_WEBHOOK_SECRET || '';
    case 'dev':
      return process.env.STRIPE_WEBHOOK_SECRET_DEV || process.env.STRIPE_WEBHOOK_SECRET || '';
    case 'local':
    default:
      return process.env.STRIPE_WEBHOOK_SECRET_LOCAL || process.env.STRIPE_WEBHOOK_SECRET || '';
  }
}

/**
 * Gets the appropriate Stripe publishable key based on the current environment
 * 
 * Uses environment variables:
 * - NEXT_PUBLIC_APP_ENV: 'local', 'dev', or 'production'
 * - NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LOCAL: Publishable key for local development
 * - NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_DEV: Publishable key for dev environment
 * - NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_PROD: Publishable key for production environment
 * 
 * @returns The environment-appropriate Stripe publishable key
 */
export function getStripePublishableKey(): string {
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  
  switch (env) {
    case 'production':
      return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_PROD || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
    case 'dev':
      return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_DEV || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
    case 'local':
    default:
      return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LOCAL || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
  }
}

/**
 * Logs diagnostic information about the Stripe configuration
 * Useful for debugging environment-specific issues
 */
export function logStripeConfiguration(): void {
  if (typeof window !== 'undefined') return; // Only run on server side
  
  const env = process.env.NEXT_PUBLIC_APP_ENV || 'local';
  const priceId = getStripePriceId();
  
  console.log('[STRIPE] Environment configuration:', {
    environment: env,
    priceId: priceId ? `${priceId.substring(0, 5)}...` : 'Not set',
    hasProdId: !!process.env.NEXT_PUBLIC_STRIPE_PRICE_ID_PROD,
    hasDevId: !!process.env.NEXT_PUBLIC_STRIPE_PRICE_ID_DEV,
    hasLocalId: !!process.env.NEXT_PUBLIC_STRIPE_PRICE_ID_LOCAL,
    hasSecretKey: !!getStripeSecretKey(),
    hasWebhookSecret: !!getStripeWebhookSecret(),
    hasPublishableKey: !!getStripePublishableKey()
  });
} 