'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/hooks/useNotifications';
import SimpleNotificationToggle from '@/components/notifications/SimpleNotificationToggle';
import NotificationPermissionRequest from '@/components/notifications/NotificationPermissionRequest';

export default function TestNotificationsPage() {
  const { user } = useAuth();
  const [testResults, setTestResults] = useState<string[]>([]);

  const {
    permission,
    fcmToken,
    preferences,
    isSupported,
    isLoading,
    error,
    canShowNotifications,
    hasValidToken,
    initializeFCM
  } = useNotifications();

  const addTestResult = (result: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${result}`]);
  };

  const handleTestNotification = async () => {
    if (!user) {
      addTestResult('❌ No user authenticated');
      return;
    }

    try {
      addTestResult('🔄 Testing notification setup...');
      
      // Test FCM initialization
      const result = await initializeFCM();
      if (result.success) {
        addTestResult('✅ FCM initialization successful');
        addTestResult(`📱 Permission: ${result.permission}`);
        if (result.token) {
          addTestResult(`🔑 Token received (length: ${result.token.length})`);
        }
      } else {
        addTestResult(`❌ FCM initialization failed: ${result.error}`);
      }
    } catch (error) {
      addTestResult(`❌ Test error: ${error}`);
    }
  };

  const handleSendTestMessage = async () => {
    if (!user || !hasValidToken) {
      addTestResult('❌ Cannot send test - no valid token');
      return;
    }

    try {
      addTestResult('🔄 Sending test notification...');
      const token = await user.getIdToken();
      
      // This would be a test endpoint - you'd need to create this
      const response = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: 'Test Notification',
          body: 'This is a test notification from your app!'
        })
      });

      if (response.ok) {
        addTestResult('✅ Test notification sent successfully');
      } else {
        addTestResult(`❌ Failed to send test notification: ${response.status}`);
      }
    } catch (error) {
      addTestResult(`❌ Test send error: ${error}`);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  if (!user) {
    return (
      <Layout title="Test Notifications">
        <Card>
          <p>Please sign in to test notifications.</p>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout title="Test Notifications" showBack={true}>
      <div className="space-y-6">
        {/* Current Status */}
        <Card>
          <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 mb-4">
            Current Notification Status
          </h2>
          <div className="space-y-2 text-sm">
            <div>📱 <strong>Browser Support:</strong> {isSupported ? '✅ Yes' : '❌ No'}</div>
            <div>🔐 <strong>Permission:</strong> {permission}</div>
            <div>🔑 <strong>Has Token:</strong> {hasValidToken ? '✅ Yes' : '❌ No'}</div>
            <div>📬 <strong>Can Show:</strong> {canShowNotifications ? '✅ Yes' : '❌ No'}</div>
            <div>⚙️ <strong>Enabled in Prefs:</strong> {preferences.enabled ? '✅ Yes' : '❌ No'}</div>
            <div>🔄 <strong>Loading:</strong> {isLoading ? '⏳ Yes' : '✅ No'}</div>
            {error && <div>❌ <strong>Error:</strong> {error}</div>}
            {fcmToken && typeof fcmToken === 'string' && fcmToken.length > 20 && (
              <div>🎫 <strong>Token:</strong> {fcmToken.substring(0, 20)}...{fcmToken.substring(fcmToken.length - 10)}</div>
            )}
          </div>
        </Card>

        {/* Test Actions */}
        <Card>
          <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 mb-4">
            Test Actions
          </h2>
          <div className="space-y-3">
            <Button
              onClick={handleTestNotification}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              disabled={isLoading}
            >
              🧪 Test FCM Setup
            </Button>
            
            <Button
              onClick={handleSendTestMessage}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
              disabled={!hasValidToken || isLoading}
            >
              📤 Send Test Notification
            </Button>

            <Button
              onClick={clearResults}
              className="w-full bg-gray-600 hover:bg-gray-700 text-white"
            >
              🗑️ Clear Results
            </Button>
          </div>
        </Card>

        {/* Permission Request */}
        <Card>
          <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 mb-4">
            Permission Request Component
          </h2>
          <NotificationPermissionRequest
            showAsCard={false}
            onSuccess={() => addTestResult('✅ Permission request successful')}
            onError={(error) => addTestResult(`❌ Permission request failed: ${error}`)}
          />
        </Card>

        {/* Simple Toggle */}
        <Card>
          <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 mb-4">
            Simple Notification Toggle
          </h2>
          <SimpleNotificationToggle
            showAsCard={false}
            onSuccess={() => addTestResult('✅ Toggle action successful')}
            onError={(error) => addTestResult(`❌ Toggle action failed: ${error}`)}
          />
        </Card>

        {/* Test Results */}
        {testResults.length > 0 && (
          <Card>
            <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 mb-4">
              Test Results
            </h2>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 max-h-64 overflow-y-auto">
              <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {testResults.join('\n')}
              </pre>
            </div>
          </Card>
        )}
      </div>
    </Layout>
  );
} 