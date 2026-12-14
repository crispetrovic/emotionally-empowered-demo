'use client';

import React, { useState } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { CheckIcon, LockIcon, CheckCircle2, XCircle, Bell, BellOff } from 'lucide-react';

// Create aliases for the icons to match the component usage
const CheckCircleIcon = CheckCircle2;
const XCircleIcon = XCircle;
const BellIcon = Bell;
const BellSlashIcon = BellOff;

interface NotificationPermissionRequestProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
  showAsCard?: boolean;
  className?: string;
}

export default function NotificationPermissionRequest({
  onSuccess,
  onError,
  showAsCard = true,
  className = ''
}: NotificationPermissionRequestProps) {
  const {
    permission,
    isSupported,
    isLoading,
    error,
    canShowNotifications,
    hasValidToken,
    requestPermission,
    initializeFCM
  } = useNotifications();

  const [isRequesting, setIsRequesting] = useState(false);

  const handleRequestPermission = async () => {
    try {
      setIsRequesting(true);
      
      const result = await initializeFCM();
      
      if (result.success) {
        onSuccess?.();
      } else {
        const errorMessage = result.error || 'Failed to enable notifications';
        onError?.(errorMessage);
      }
    } catch (err) {
      const errorMessage = 'An unexpected error occurred';
      onError?.(errorMessage);
    } finally {
      setIsRequesting(false);
    }
  };

  const getPermissionIcon = () => {
    switch (permission) {
      case 'granted':
        return <CheckCircleIcon className="w-6 h-6 text-green-600" />;
      case 'denied':
        return <XCircleIcon className="w-6 h-6 text-red-600" />;
      default:
        return <BellIcon className="w-6 h-6 text-gray-600" />;
    }
  };

  const getPermissionStatus = () => {
    if (canShowNotifications && hasValidToken) {
      return {
        title: '✅ Notifications Enabled',
        description: 'You\'ll receive daily reminders to check in with your emotions.',
        color: 'text-green-600'
      };
    }

    if (permission === 'denied') {
      return {
        title: '🔕 Notifications Blocked',
        description: 'To enable notifications, please allow them in your browser settings.',
        color: 'text-red-600'
      };
    }

    if (!isSupported) {
      return {
        title: '❌ Not Supported',
        description: 'Your browser doesn\'t support push notifications.',
        color: 'text-gray-600'
      };
    }

    return {
      title: '🔔 Enable Notifications',
      description: 'Get gentle daily reminders to practice emotional awareness.',
      color: 'text-blue-600'
    };
  };

  const status = getPermissionStatus();
  const showRequestButton = isSupported && permission !== 'granted' && permission !== 'denied';
  const showSettingsPrompt = permission === 'denied';

  const content = (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex items-start space-x-3">
        {getPermissionIcon()}
        <div className="flex-1">
          <h3 className={`text-lg font-semibold ${status.color} theme-transition`}>
            {status.title}
          </h3>
          <p className="text-gray-600 dark:text-gray-300 text-sm mt-1 theme-transition">
            {status.description}
          </p>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 theme-transition">
          <p className="text-red-600 dark:text-red-400 text-sm theme-transition">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {(isLoading || isRequesting) && (
        <div className="flex items-center space-x-2">
          <LoadingSpinner size="sm" />
          <span className="text-sm text-gray-600 dark:text-gray-300 theme-transition">
            Setting up notifications...
          </span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2">
        {showRequestButton && !isLoading && !isRequesting && (
          <Button
            onClick={handleRequestPermission}
            disabled={!isSupported}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            <BellIcon className="w-4 h-4 mr-2" />
            Enable Notifications
          </Button>
        )}

        {showSettingsPrompt && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 theme-transition">
            <p className="text-yellow-800 dark:text-yellow-200 text-sm theme-transition">
              <strong>To enable notifications:</strong>
            </p>
            <ol className="text-yellow-700 dark:text-yellow-300 text-sm mt-1 ml-4 list-decimal theme-transition">
              <li>Click the lock icon in your browser's address bar</li>
              <li>Change notifications from "Block" to "Allow"</li>
              <li>Refresh this page</li>
            </ol>
          </div>
        )}

        {canShowNotifications && hasValidToken && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 theme-transition">
            <div className="flex items-center space-x-2">
              <CheckCircleIcon className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span className="text-green-800 dark:text-green-200 text-sm font-medium theme-transition">
                You're all set! You'll receive daily reminders at 9 AM and 6 PM.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Additional Info */}
      {isSupported && (
        <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1 theme-transition">
          <p>• Notifications help you build consistent emotional awareness habits</p>
          <p>• You can disable them anytime in your browser settings</p>
          <p>• We respect your privacy and only send helpful reminders</p>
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

// Compact version for settings or smaller spaces
export function NotificationToggle({ className = '' }: { className?: string }) {
  const {
    permission,
    isSupported,
    canShowNotifications,
    hasValidToken,
    initializeFCM
  } = useNotifications();

  const [isToggling, setIsToggling] = useState(false);

  const handleToggle = async () => {
    if (canShowNotifications) {
      // For now, we can't programmatically disable notifications
      // User needs to do it in browser settings
      alert('To disable notifications, please use your browser settings.');
      return;
    }

    try {
      setIsToggling(true);
      await initializeFCM();
    } catch (error) {
      console.error('Failed to enable notifications:', error);
    } finally {
      setIsToggling(false);
    }
  };

  if (!isSupported) {
    return (
      <div className={`flex items-center space-x-2 text-gray-500 ${className}`}>
        <BellSlashIcon className="w-4 h-4" />
        <span className="text-sm">Notifications not supported</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-between ${className}`}>
      <div className="flex items-center space-x-2">
        {canShowNotifications && hasValidToken ? (
          <CheckCircleIcon className="w-4 h-4 text-green-600" />
        ) : (
          <BellIcon className="w-4 h-4 text-gray-600" />
        )}
        <span className="text-sm font-medium">
          Daily Reminders
        </span>
      </div>
      
      <Button
        onClick={handleToggle}
        disabled={isToggling || permission === 'denied'}
        size="sm"
        variant={canShowNotifications && hasValidToken ? 'secondary' : 'primary'}
      >
        {isToggling ? (
          <LoadingSpinner size="sm" />
        ) : canShowNotifications && hasValidToken ? (
          'Enabled'
        ) : permission === 'denied' ? (
          'Blocked'
        ) : (
          'Enable'
        )}
      </Button>
    </div>
  );
} 