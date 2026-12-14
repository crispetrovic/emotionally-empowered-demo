'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function TestFCMTokenPage() {
  const { user } = useAuth();
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [userFcmToken, setUserFcmToken] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [platform, setPlatform] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Detect platform
    const userAgent = navigator.userAgent;
    if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
      setPlatform('iOS Safari');
    } else if (userAgent.includes('Android')) {
      setPlatform('Android');
    } else if (userAgent.includes('Mac')) {
      setPlatform('macOS');
    } else {
      setPlatform('Desktop');
    }

    // Check notification permission
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }

    // Get current FCM token
    const getCurrentFcmToken = async () => {
      try {
        const { getMessagingInstance } = await import('@/lib/firebase');
        const messaging = await getMessagingInstance();
        
        if (messaging) {
          const { getToken } = await import('firebase/messaging');
          const token = await getToken(messaging, {
            vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY
          });
          setFcmToken(token);
        }
      } catch (err) {
        setError(`FCM Token Error: ${err}`);
      }
    };

    getCurrentFcmToken();
  }, []);

  useEffect(() => {
    // Get user's stored FCM token from database
    const getUserFcmToken = async () => {
      if (!user) return;
      
      try {
        const response = await fetch(`/api/user/fcm-token?uid=${user.uid}`);
        const data = await response.json();
        setUserFcmToken(data.fcmToken || null);
      } catch (err) {
        setError(`Database Token Error: ${err}`);
      }
    };

    getUserFcmToken();
  }, [user]);

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
    }
  };

  const updateFcmToken = async () => {
    if (!user || !fcmToken) return;

    try {
      const response = await fetch('/api/user/update-fcm-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fcmToken })
      });
      
      if (response.ok) {
        setUserFcmToken(fcmToken);
        alert('FCM token updated successfully!');
      } else {
        alert('Failed to update FCM token');
      }
    } catch (err) {
      alert(`Error updating FCM token: ${err}`);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <h1 className="text-2xl font-bold mb-6">FCM Token Diagnostic</h1>
      
      <div className="space-y-6">
        {/* Platform Info */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Platform Information</h2>
          <p><strong>Platform:</strong> {platform}</p>
          <p><strong>User Agent:</strong> {navigator.userAgent}</p>
        </div>

        {/* Notification Permission */}
        <div className="bg-yellow-50 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Notification Permission</h2>
          <p><strong>Status:</strong> {notificationPermission}</p>
          {notificationPermission !== 'granted' && (
            <button 
              onClick={requestNotificationPermission}
              className="mt-2 bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
            >
              Request Permission
            </button>
          )}
        </div>

        {/* Current FCM Token */}
        <div className="bg-green-50 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Current FCM Token (This Device)</h2>
          {fcmToken ? (
            <div>
              <p className="text-sm font-mono bg-white p-2 rounded border break-all">
                {fcmToken}
              </p>
              <p className="text-green-600 mt-2">✅ FCM token available</p>
            </div>
          ) : (
            <p className="text-red-600">❌ No FCM token available</p>
          )}
        </div>

        {/* Stored FCM Token */}
        <div className="bg-purple-50 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Stored FCM Token (Database)</h2>
          {userFcmToken ? (
            <div>
              <p className="text-sm font-mono bg-white p-2 rounded border break-all">
                {userFcmToken}
              </p>
              <p className={`mt-2 ${fcmToken === userFcmToken ? 'text-green-600' : 'text-orange-600'}`}>
                {fcmToken === userFcmToken ? '✅ Tokens match' : '⚠️ Tokens do not match'}
              </p>
            </div>
          ) : (
            <p className="text-red-600">❌ No FCM token stored in database</p>
          )}
        </div>

        {/* Actions */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Actions</h2>
          <div className="space-x-4">
            {fcmToken && fcmToken !== userFcmToken && (
              <button 
                onClick={updateFcmToken}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Update Stored Token
              </button>
            )}
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 p-4 rounded-lg">
            <h2 className="text-lg font-semibold mb-2 text-red-800">Error</h2>
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-gray-100 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Instructions</h2>
          <ol className="list-decimal list-inside space-y-2">
            <li>Check that notification permission is "granted"</li>
            <li>Verify FCM token is available on this device</li>
            <li>Ensure stored token matches current token</li>
            <li>If tokens don't match, click "Update Stored Token"</li>
            <li>Test notifications should then work on this device</li>
          </ol>
        </div>
      </div>
    </div>
  );
} 