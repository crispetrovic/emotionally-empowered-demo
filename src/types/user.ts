import { User as FirebaseUser } from 'firebase/auth';

// Subscription status types
export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled' | 'incomplete' | 'incomplete_expired' | 'unpaid' | 'paused' | 'free';

export interface CustomUser extends FirebaseUser {
  currentStatus?: string;
  entryCount?: number;
  subscriptionStatus?: SubscriptionStatus;
  subscriptionId?: string;
  subscriptionCreatedAt?: string;
  subscriptionUpdatedAt?: string;
  subscriptionCanceledAt?: string;
  subscriptionPeriodEnd?: string;
  isAdmin?: boolean;
} 