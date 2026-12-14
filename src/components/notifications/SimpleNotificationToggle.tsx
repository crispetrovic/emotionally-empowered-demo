'use client';

import React, { useState } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface SimpleNotificationToggleProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
  showAsCard?: boolean;
  className?: string;
}

export default function SimpleNotificationToggle({
  onSuccess,
  onError,
  showAsCard = true,
  className = ''
}: SimpleNotificationToggleProps) {
  const {
    permission,
    isSupported,
    isLoading,
    error,
    canShowNotifications,
    hasValidToken,
    preferences,
    enableNotifications,
    disableNotifications
  } = useNotifications();

  const [isRequesting, setIsRequesting] = useState(false);

  const isEnabled = preferences.enabled !== false && canShowNotifications && hasValidToken;
  const isExplicitlyDisabled = preferences.enabled === false;

  const handleToggleNotifications = async () => {
    try {
      setIsRequesting(true);
      
      if (isEnabled) {
        // Disable notifications
        const success = await disableNotifications();
        if (success) {
          onSuccess?.();
        } else {
          onError?.('Failed to disable notifications');
        }
      } else {
        // Enable notifications
        const result = await enableNotifications();
        
        if (result.success) {
          onSuccess?.();
        } else {
          const errorMessage = result.error || 'Failed to enable notifications';
          onError?.(errorMessage);
        }
      }
    } catch (err) {
      const errorMessage = 'An unexpected error occurred';
      onError?.(errorMessage);
    } finally {
      setIsRequesting(false);
    }
  };

  // Check if we're on iOS Safari
  const isIOSSafari = () => {
    if (typeof window === 'undefined') return false;
    const userAgent = navigator.userAgent;
    const isIOS = /iPad|iPhone|iPod/.test(userAgent);
    const isSafari = /Safari/.test(userAgent) && !/Chrome|CriOS|FxiOS/.test(userAgent);
    return isIOS && isSafari;
  };

  const getStatusMessage = () => {
    if (isEnabled) {
      return {
        title: '✅ Daily Reminders Enabled',
        description: 'You\'ll receive gentle reminders at 9 AM and 6 PM to check in with your emotions.',
        color: 'text-green-600',
        bgColor: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
      };
    }

    if (isExplicitlyDisabled) {
      return {
        title: '🔕 Daily Reminders Disabled',
        description: 'You\'ve disabled daily reminders. You can re-enable them anytime below.',
        color: 'text-gray-600',
        bgColor: 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800'
      };
    }

    if (canShowNotifications && hasValidToken) {
      return {
        title: '✅ Notifications Enabled',
        description: 'You\'ll receive daily reminders to check in with your emotions.',
        color: 'text-green-600',
        bgColor: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
      };
    }

    if (permission === 'denied') {
      const iosMessage = isIOSSafari() 
        ? 'On iOS Safari, try adding this app to your home screen first, then enable notifications in Settings > Safari > Notifications.'
        : 'To enable notifications, please allow them in your browser settings.';
      
      return {
        title: '🔕 Notifications Blocked',
        description: iosMessage,
        color: 'text-red-600',
        bgColor: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      };
    }

    if (!isSupported) {
      const iosMessage = isIOSSafari()
        ? 'iOS Safari requires iOS 16.4+ for push notifications. Please update your iOS version.'
        : 'Your browser doesn\'t support push notifications.';
      
      return {
        title: '❌ Not Supported',
        description: iosMessage,
        color: 'text-gray-600',
        bgColor: 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800'
      };
    }

    return {
      title: '🔔 Enable Daily Reminders',
      description: isIOSSafari() 
        ? 'Get gentle daily reminders to practice emotional awareness. On iOS Safari, you may need to add this app to your home screen first.'
        : 'Get gentle daily reminders to practice emotional awareness.',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
    };
  };

  const status = getStatusMessage();
  const showRequestButton = isSupported && permission !== 'granted' && permission !== 'denied';
  const showSettingsPrompt = permission === 'denied';

  const content = (
    <div className={`space-y-4 ${className}`}>
      {/* Status Display */}
      <div className={`p-4 rounded-lg border ${status.bgColor} theme-transition`}>
        <h3 className={`text-lg font-semibold ${status.color} theme-transition`}>
          {status.title}
        </h3>
        <p className="text-gray-600 dark:text-gray-300 text-sm mt-1 theme-transition">
          {status.description}
        </p>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 theme-transition">
          <p className="text-red-600 dark:text-red-400 text-sm theme-transition">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {(isLoading || isRequesting) && (
        <div className="flex items-center justify-center space-x-2 p-4">
          <LoadingSpinner size="sm" />
          <span className="text-sm text-gray-600 dark:text-gray-300 theme-transition">
            Setting up notifications...
          </span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-3">
        {/* Enable/Disable Toggle Button */}
        {isSupported && permission !== 'denied' && !isLoading && !isRequesting && (
          <div className="flex justify-center">
            <Button
              onClick={handleToggleNotifications}
              disabled={!isSupported}
              className={`${isEnabled 
                ? 'bg-gray-600 hover:bg-gray-700' 
                : 'bg-blue-600 hover:bg-blue-700'
              } text-white px-6 py-2`}
            >
              {isEnabled ? '🔕 Disable Daily Reminders' : '🔔 Enable Daily Reminders'}
            </Button>
          </div>
        )}

        {showSettingsPrompt && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 theme-transition">
            <p className="text-yellow-800 dark:text-yellow-200 text-sm font-medium theme-transition">
              <strong>To enable notifications:</strong>
            </p>
            {isIOSSafari() ? (
              <ol className="text-yellow-700 dark:text-yellow-300 text-sm mt-2 ml-4 list-decimal space-y-1 theme-transition">
                <li>Add this app to your home screen (tap Share → Add to Home Screen)</li>
                <li>Open the app from your home screen</li>
                <li>Try enabling notifications again</li>
                <li>If still not working, go to Settings → Safari → Notifications and enable them</li>
              </ol>
            ) : (
              <ol className="text-yellow-700 dark:text-yellow-300 text-sm mt-2 ml-4 list-decimal space-y-1 theme-transition">
                <li>Click the lock icon in your browser's address bar</li>
                <li>Change notifications from "Block" to "Allow"</li>
                <li>Refresh this page</li>
              </ol>
            )}
          </div>
        )}

        {isEnabled && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 theme-transition">
            <div className="flex items-center space-x-2">
              <span className="text-green-600 dark:text-green-400">✅</span>
              <span className="text-green-800 dark:text-green-200 text-sm font-medium theme-transition">
                Perfect! You'll receive daily reminders at 9 AM and 6 PM.
              </span>
            </div>
            <p className="text-green-700 dark:text-green-300 text-xs mt-1 theme-transition">
              Times are based on your timezone. Use the button above to disable anytime.
            </p>
          </div>
        )}

        {isExplicitlyDisabled && (
          <div className="bg-gray-50 dark:bg-gray-900/20 border border-gray-200 dark:border-gray-800 rounded-lg p-4 theme-transition">
            <div className="flex items-center space-x-2">
              <span className="text-gray-600 dark:text-gray-400">🔕</span>
              <span className="text-gray-800 dark:text-gray-200 text-sm font-medium theme-transition">
                Daily reminders are currently disabled.
              </span>
            </div>
            <p className="text-gray-700 dark:text-gray-300 text-xs mt-1 theme-transition">
              You can re-enable them anytime using the button above.
            </p>
          </div>
        )}
      </div>

      {/* Additional Info */}
      {isSupported && (
        <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg theme-transition">
          <p>💡 <strong>Why notifications help:</strong></p>
          <ul className="ml-4 space-y-1">
            <li>• Build consistent emotional awareness habits</li>
            <li>• Gentle reminders to check in with yourself</li>
            <li>• Improve your emotional intelligence over time</li>
          </ul>
          <p className="mt-2">🔒 <strong>Privacy:</strong> We only send helpful reminders, never spam.</p>
        </div>
      )}
    </div>
  );

  if (showAsCard) {
    return (
      <Card className="p-6">
        {content}
      </Card>
    );
  }

  return content;
}

// Compact version for settings
export function NotificationStatus({ className = '' }: { className?: string }) {
  const {
    permission,
    isSupported,
    canShowNotifications,
    hasValidToken
  } = useNotifications();

  if (!isSupported) {
    return (
      <div className={`flex items-center space-x-2 text-gray-500 ${className}`}>
        <span>❌</span>
        <span className="text-sm">Notifications not supported</span>
      </div>
    );
  }

  const getStatusInfo = () => {
    if (canShowNotifications && hasValidToken) {
      return { icon: '✅', text: 'Daily reminders enabled', color: 'text-green-600' };
    }
    if (permission === 'denied') {
      return { icon: '🔕', text: 'Notifications blocked', color: 'text-red-600' };
    }
    return { icon: '🔔', text: 'Notifications available', color: 'text-blue-600' };
  };

  const status = getStatusInfo();

  return (
    <div className={`flex items-center space-x-2 ${status.color} ${className}`}>
      <span>{status.icon}</span>
      <span className="text-sm font-medium">{status.text}</span>
    </div>
  );
} 