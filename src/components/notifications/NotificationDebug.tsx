'use client';

import React, { useState, useEffect } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

export default function NotificationDebug() {
  const { user } = useAuth();
  const {
    permission,
    isSupported,
    isLoading,
    error,
    canShowNotifications,
    hasValidToken,
    preferences,
    fcmToken
  } = useNotifications();

  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [testResult, setTestResult] = useState<string>('');

  useEffect(() => {
    // Gather debug information
    const info = {
      // Browser support
      isSupported,
      permission,
      canShowNotifications,
      
      // Token status
      hasValidToken,
      fcmTokenLength: fcmToken ? fcmToken.length : 0,
      fcmTokenPreview: fcmToken ? fcmToken.substring(0, 20) + '...' : 'None',
      
      // User preferences
      preferences,
      
      // Service Worker
      serviceWorkerRegistration: 'serviceWorker' in navigator ? 'Supported' : 'Not supported',
      
      // User auth
      userAuthenticated: !!user,
      userId: user?.uid || 'None',
      
      // Other
      isLoading,
      error,
      userAgent: navigator.userAgent,
      protocol: window.location.protocol
    };
    
    setDebugInfo(info);
  }, [isSupported, permission, canShowNotifications, hasValidToken, fcmToken, preferences, isLoading, error, user]);

  const sendTestNotification = async () => {
    if (!user) {
      setTestResult('❌ User not authenticated');
      return;
    }

    try {
      setTestResult('🔄 Sending test notification...');
      
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: 'Debug Test',
          message: 'This is a debug test notification from the notification debug component.'
        })
      });

      const result = await response.json();
      
      if (response.ok) {
        setTestResult(`✅ Success: Sent to ${result.sentCount} users, ${result.failedCount} failures`);
      } else {
        setTestResult(`❌ Error: ${result.error}`);
      }
    } catch (error) {
      setTestResult(`❌ Exception: ${error}`);
    }
  };

  const checkServiceWorker = async () => {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          setTestResult(`✅ Service Worker: Active (${registration.scope})`);
        } else {
          setTestResult('❌ Service Worker: Not registered');
        }
      } catch (error) {
        setTestResult(`❌ Service Worker Error: ${error}`);
      }
    } else {
      setTestResult('❌ Service Worker: Not supported');
    }
  };

  const refreshFCMToken = async () => {
    try {
      setTestResult('🔄 Refreshing FCM token...');
      
      // This will trigger the useNotifications hook to refresh
      window.location.reload();
    } catch (error) {
      setTestResult(`❌ Refresh Error: ${error}`);
    }
  };

  const testBrowserNotification = async () => {
    try {
      setTestResult('🔄 Testing direct browser notification...');
      
      // Test direct browser notification (not FCM)
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          const notification = new Notification('🔊 Sound Test', {
            body: 'Direct browser notification with sound attempt',
            icon: '/favicon.ico',
            tag: 'browser-test',
            silent: false,
            requireInteraction: true
          });
          
          notification.onclick = () => {
            window.focus();
            notification.close();
          };
          
          setTestResult('✅ Direct browser notification sent! Check if sound played.');
        } else {
          setTestResult('❌ Browser notification permission denied');
        }
      } else {
        setTestResult('❌ Browser notifications not supported');
      }
    } catch (error) {
      setTestResult(`❌ Browser notification error: ${error}`);
    }
  };

  return (
    <Card className="space-y-4">
      <h3 className="text-lg font-semibold">🔧 Notification Debug</h3>
      
      {/* Debug Information */}
      <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
        <h4 className="font-medium mb-2">Debug Information:</h4>
        <pre className="text-xs overflow-auto">
          {JSON.stringify(debugInfo, null, 2)}
        </pre>
      </div>

      {/* Test Actions */}
      <div className="space-y-2">
        <Button onClick={sendTestNotification} className="w-full">
          🧪 Send Test Notification
        </Button>
        
        <Button onClick={checkServiceWorker} variant="secondary" className="w-full">
          🔍 Check Service Worker
        </Button>
        
        <Button onClick={refreshFCMToken} variant="secondary" className="w-full">
          🔄 Refresh FCM Token
        </Button>

        <Button onClick={testBrowserNotification} variant="secondary" className="w-full">
          🔄 Test Browser Notification
        </Button>
      </div>

      {/* Test Results */}
      {testResult && (
        <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
          <p className="text-sm font-mono">{testResult}</p>
        </div>
      )}

      {/* Quick Status */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className={`p-2 rounded ${isSupported ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          Browser: {isSupported ? '✅ Supported' : '❌ Not Supported'}
        </div>
        <div className={`p-2 rounded ${permission === 'granted' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          Permission: {permission || 'Unknown'}
        </div>
        <div className={`p-2 rounded ${hasValidToken ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          FCM Token: {hasValidToken ? '✅ Valid' : '❌ Missing'}
        </div>
        <div className={`p-2 rounded ${preferences.enabled !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
          Enabled: {preferences.enabled !== false ? '✅ Yes' : '🔕 No'}
        </div>
      </div>
    </Card>
  );
} 