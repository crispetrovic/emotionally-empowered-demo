'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import logger from '@/utils/logger';

interface UserDebugInfo {
  userExists: boolean;
  userId: string;
  userEmail: string;
  hasFcmToken: boolean;
  fcmTokenLength: number;
  fcmTokenPreview: string;
  fcmTokenUpdatedAt: string;
  notificationPreferences: any;
  notificationsEnabled: boolean;
  dailyRemindersEnabled: boolean;
  wouldReceiveAdminNotifications: boolean;
  timezone: string;
  isAdmin: boolean;
  rawNotificationPreferences: any;
  hasValidFcmTokenType: boolean;
}

interface DebugResult {
  overall: 'success' | 'warning' | 'error';
  message: string;
  details: any;
}

export default function UserNotificationDebug() {
  const { user } = useAuth();
  const [debugInfo, setDebugInfo] = useState<UserDebugInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugResult, setDebugResult] = useState<DebugResult | null>(null);
  const [testResult, setTestResult] = useState<string>('');

  const fetchDebugInfo = async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      setError(null);

      const authToken = await user.getIdToken();
      const response = await fetch('/api/debug/user-notification-status', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setDebugInfo(data.debug);
        logger.info('User notification debug info loaded', { 
          context: 'UserNotificationDebug',
          wouldReceiveNotifications: data.debug.wouldReceiveAdminNotifications
        });
      } else {
        setError(data.error || 'Failed to load debug info');
        logger.error('Failed to load user notification debug info', new Error(data.error), { 
          context: 'UserNotificationDebug' 
        });
      }
    } catch (err) {
      const errorMessage = 'Failed to fetch debug info';
      setError(errorMessage);
      logger.error(errorMessage, err as Error, { context: 'UserNotificationDebug' });
    } finally {
      setIsLoading(false);
    }
  };

  const checkUserNotificationStatus = async () => {
    if (!user) {
      setDebugResult({
        overall: 'error',
        message: 'User not authenticated',
        details: {}
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/debug/user-notification-status', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${await user.getIdToken()}`
        }
      });

      const result = await response.json();
      
      if (result.success) {
        const debug = result.debug;
        setDebugResult({
          overall: debug.wouldReceiveAdminNotifications ? 'success' : 'error',
          message: debug.wouldReceiveAdminNotifications 
            ? 'You WOULD receive admin notifications' 
            : 'You WOULD NOT receive admin notifications',
          details: {
            userInfo: {
              email: debug.userEmail,
              userId: debug.userId,
              isAdmin: debug.isAdmin,
              timezone: debug.timezone
            },
            fcmToken: {
              hasToken: debug.hasFcmToken,
              tokenLength: debug.fcmTokenLength,
              tokenPreview: debug.fcmTokenPreview,
              lastUpdated: debug.fcmTokenUpdatedAt,
              isValidType: debug.hasValidFcmTokenType
            },
            preferences: {
              enabled: debug.notificationsEnabled,
              dailyReminders: debug.dailyRemindersEnabled
            },
            rawPreferences: debug.rawNotificationPreferences
          }
        });
      } else {
        setDebugResult({
          overall: 'error',
          message: result.error || 'Failed to get debug info',
          details: {}
        });
      }
    } catch (error) {
      setDebugResult({
        overall: 'error',
        message: 'Failed to check notification status',
        details: { error: (error as Error).message }
      });
    } finally {
      setIsLoading(false);
    }
  };

  const testDirectBrowserNotification = async () => {
    try {
      setTestResult('🔄 Testing direct browser notification...');
      
      // Test direct browser notification (not FCM)
      if ('Notification' in window) {
        const permission = Notification.permission;
        
        if (permission === 'granted') {
          // Create a test notification with sound
          const notification = new Notification('🔊 Direct Browser Test', {
            body: 'This is a direct browser notification test. You should hear a sound!',
            icon: '/favicon.ico',
            tag: 'browser-test-' + Date.now(),
            silent: false,
            requireInteraction: false
          });
          
          notification.onclick = () => {
            console.log('Direct notification clicked!');
            window.focus();
            notification.close();
          };

          // Auto-close after 10 seconds
          setTimeout(() => {
            notification.close();
          }, 10000);
          
          setTestResult('✅ Direct browser notification sent! Did you see/hear it?');
        } else if (permission === 'denied') {
          setTestResult('❌ Browser notification permission is denied');
        } else {
          // Try to request permission
          const newPermission = await Notification.requestPermission();
          if (newPermission === 'granted') {
            setTestResult('✅ Permission granted! Click test again to send notification.');
          } else {
            setTestResult('❌ Permission request failed or denied');
          }
        }
      } else {
        setTestResult('❌ Browser notifications not supported');
      }
    } catch (error) {
      setTestResult(`❌ Browser notification error: ${(error as Error).message}`);
    }
  };

  const testServiceWorkerNotification = async () => {
    try {
      setTestResult('🔄 Testing service worker notification...');
      
      // Test if service worker can show notifications
      if ('serviceWorker' in navigator) {
        console.log('🔧 Service worker test starting...');
        
        // Check current permission
        const permission = Notification.permission;
        console.log('🔧 Current notification permission:', permission);
        
        if (permission !== 'granted') {
          setTestResult('❌ Notification permission not granted for service worker');
          return;
        }
        
        // Get service worker registration
        const registration = await navigator.serviceWorker.ready;
        console.log('🔧 Service worker registration:', registration);
        console.log('🔧 Service worker scope:', registration.scope);
        console.log('🔧 Service worker active:', !!registration.active);
        
        if (registration) {
          console.log('🔧 Service worker ready, showing notification...');
          
          // Try to show notification and catch any errors
          try {
            const notificationPromise = registration.showNotification('🔧 Service Worker Test', {
              body: 'This notification is sent directly from the service worker',
              icon: '/favicon.ico',
              tag: 'sw-test-' + Date.now(),
              silent: false
            });
            
            console.log('🔧 showNotification called, promise:', notificationPromise);
            await notificationPromise;
            console.log('🔧 showNotification promise resolved');
            
            setTestResult('✅ Service worker notification sent! Did you see it?');
          } catch (showError) {
            console.error('🔧 Error showing service worker notification:', showError);
            setTestResult(`❌ Service worker showNotification failed: ${(showError as Error).message}`);
          }
        } else {
          setTestResult('❌ Service worker not ready');
        }
      } else {
        setTestResult('❌ Service worker not supported');
      }
    } catch (error) {
      console.error('🔧 Service worker test error:', error);
      setTestResult(`❌ Service worker notification error: ${(error as Error).message}`);
    }
  };

  const testFCMDirectly = async () => {
    if (!user) {
      setTestResult('❌ User not authenticated');
      return;
    }

    try {
      setTestResult('🔄 Testing FCM notification directly...');
      
      const response = await fetch('/api/admin/send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await user.getIdToken()}`
        },
        body: JSON.stringify({
          title: '🧪 FCM Direct Test',
          message: 'This is a direct FCM test notification sent just to you!'
        })
      });

      const result = await response.json();
      
      if (result.success) {
        setTestResult(`✅ FCM test sent! Success: ${result.sentCount}, Failed: ${result.failedCount}. Check for notification!`);
      } else {
        setTestResult(`❌ FCM test failed: ${result.error}`);
      }
    } catch (error) {
      setTestResult(`❌ FCM test error: ${(error as Error).message}`);
    }
  };

  if (!user) {
    return (
      <Card className="p-6">
        <p className="text-gray-600 dark:text-gray-300">User not authenticated</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
            🔍 Your Notification Status Debug
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            This tool analyzes why you might not be receiving notifications despite having correct settings.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            onClick={checkUserNotificationStatus}
            disabled={isLoading}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            {isLoading ? <LoadingSpinner size="sm" /> : '🔍 Check Status'}
          </Button>

          <Button
            onClick={testDirectBrowserNotification}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            🔊 Test Browser Notification
          </Button>

          <Button
            onClick={testServiceWorkerNotification}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            🔧 Test Service Worker Notification
          </Button>

          <Button
            onClick={testFCMDirectly}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            📱 Test FCM Notification
          </Button>
        </div>

        {/* Test Results */}
        {testResult && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Test Results:</h4>
            <p className="text-sm text-blue-800 dark:text-blue-200">{testResult}</p>
          </div>
        )}

        {/* Debug Results */}
        {debugResult && (
          <div className={`rounded-lg p-4 border ${
            debugResult.overall === 'success' 
              ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
              : debugResult.overall === 'warning'
              ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800' 
              : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
          }`}>
            <div className="flex items-center mb-3">
              <span className="text-2xl mr-2">
                {debugResult.overall === 'success' ? '✅' : 
                 debugResult.overall === 'warning' ? '⚠️' : '❌'}
              </span>
              <h4 className={`font-semibold ${
                debugResult.overall === 'success' ? 'text-green-800 dark:text-green-200' :
                debugResult.overall === 'warning' ? 'text-yellow-800 dark:text-yellow-200' :
                'text-red-800 dark:text-red-200'
              }`}>
                {debugResult.message}
              </h4>
            </div>

            {/* User Info */}
            {debugResult.details.userInfo && (
              <div className="mb-4">
                <h5 className="font-medium mb-2">User Info</h5>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>📧 <strong>Email:</strong> {debugResult.details.userInfo.email}</div>
                  <div>🆔 <strong>User ID:</strong> {debugResult.details.userInfo.userId?.substring(0, 8)}...</div>
                  <div>👑 <strong>Admin:</strong> {debugResult.details.userInfo.isAdmin ? '✅ Yes' : '❌ No'}</div>
                  <div>🌍 <strong>Timezone:</strong> {debugResult.details.userInfo.timezone || 'Not set'}</div>
                </div>
              </div>
            )}

            {/* FCM Token Status */}
            {debugResult.details.fcmToken && (
              <div className="mb-4">
                <h5 className="font-medium mb-2">FCM Token</h5>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>📱 <strong>Has Token:</strong> {debugResult.details.fcmToken.hasToken ? '✅ Yes' : '❌ No'}</div>
                  <div>📏 <strong>Length:</strong> {debugResult.details.fcmToken.tokenLength} chars</div>
                  <div>🔍 <strong>Preview:</strong> {debugResult.details.fcmToken.tokenPreview}</div>
                  <div>🕐 <strong>Updated:</strong> {debugResult.details.fcmToken.lastUpdated}</div>
                  <div className="col-span-2">✅ <strong>Valid Type:</strong> {debugResult.details.fcmToken.isValidType ? '✅ String' : '❌ Invalid'}</div>
                </div>
              </div>
            )}

            {/* Preferences */}
            {debugResult.details.preferences && (
              <div className="mb-4">
                <h5 className="font-medium mb-2">Preferences</h5>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>🔔 <strong>Enabled:</strong> {debugResult.details.preferences.enabled ? '✅ Yes' : '❌ No'}</div>
                  <div>⏰ <strong>Daily Reminders:</strong> {debugResult.details.preferences.dailyReminders ? '✅ Yes' : '❌ No'}</div>
                </div>
              </div>
            )}

            {/* Raw Preferences Data */}
            {debugResult.details.rawPreferences && (
              <div className="mb-4">
                <h5 className="font-medium mb-2">Raw Preferences</h5>
                <pre className="text-xs bg-gray-100 dark:bg-gray-800 p-2 rounded overflow-x-auto">
                  {JSON.stringify(debugResult.details.rawPreferences, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}

        <div className="bg-gray-50 dark:bg-gray-900/20 border border-gray-200 dark:border-gray-800 rounded-lg p-4">
          <h5 className="font-medium mb-2">🧪 Debugging Steps:</h5>
          <ol className="text-sm text-gray-600 dark:text-gray-400 list-decimal ml-4 space-y-1">
            <li><strong>Check Status</strong> - Verify your notification settings in our database</li>
            <li><strong>Test Browser Notification</strong> - Send a direct browser notification (bypasses FCM)</li>
            <li><strong>Test Service Worker Notification</strong> - Send a notification from the service worker</li>
            <li><strong>Test FCM Notification</strong> - Send an FCM notification directly to you</li>
            <li>Compare results to identify where the issue occurs</li>
          </ol>
        </div>
      </div>
    </Card>
  );
} 