// Notification permission status
export type NotificationPermissionStatus = 'granted' | 'denied' | 'default';

// FCM token management interfaces
export interface FCMTokenData {
  token: string;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

// Notification preferences
export interface NotificationPreferences {
  dailyReminders?: boolean;
  morningTime?: string; // Format: "HH:MM"
  eveningTime?: string; // Format: "HH:MM"
  timezone?: string; // IANA timezone string
  enabled?: boolean;
}

// FCM initialization result
export interface FCMInitResult {
  success: boolean;
  token?: string;
  permission: NotificationPermissionStatus;
  error?: string;
}

// Foreground notification payload
export interface NotificationPayload {
  notification?: {
    title?: string;
    body?: string;
    icon?: string;
    badge?: string;
    image?: string;
    tag?: string;
    requireInteraction?: boolean;
  };
  data?: {
    [key: string]: string;
  };
  fcmOptions?: {
    link?: string;
  };
}

// User notification state
export interface UserNotificationState {
  permission: NotificationPermissionStatus;
  fcmToken: string | null;
  preferences: NotificationPreferences;
  isSupported: boolean;
  isLoading: boolean;
  error: string | null;
}

// API response types
export interface SaveTokenResponse {
  success: boolean;
  error?: string;
}

export interface NotificationPreferencesResponse {
  success: boolean;
  preferences?: NotificationPreferences;
  error?: string;
}

// Hook return types
export interface UseNotificationsReturn {
  // State
  permission: NotificationPermissionStatus;
  fcmToken: string | null;
  preferences: NotificationPreferences;
  isSupported: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  requestPermission: () => Promise<NotificationPermissionStatus>;
  initializeFCM: () => Promise<FCMInitResult>;
  updatePreferences: (preferences: Partial<NotificationPreferences>) => Promise<boolean>;
  refreshToken: () => Promise<string | null>;
  disableNotifications: () => Promise<boolean>;
  enableNotifications: () => Promise<FCMInitResult>;
  
  // Utilities
  canShowNotifications: boolean;
  hasValidToken: boolean;
} 