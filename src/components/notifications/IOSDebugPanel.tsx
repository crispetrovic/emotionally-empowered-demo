'use client';

import React, { useState, useEffect } from 'react';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

export default function IOSDebugPanel() {
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);

  // Check if we're on iOS Safari
  const isIOSSafari = () => {
    if (typeof window === 'undefined') return false;
    const userAgent = navigator.userAgent;
    const isIOS = /iPad|iPhone|iPod/.test(userAgent);
    const isSafari = /Safari/.test(userAgent) && !/Chrome|CriOS|FxiOS/.test(userAgent);
    return isIOS && isSafari;
  };

  useEffect(() => {
    if (isIOSSafari()) {
      setIsVisible(true);
      
      const gatherDebugInfo = () => {
        const info = {
          // Device Info
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          
          // iOS Version
          iOSVersion: (() => {
            const match = navigator.userAgent.match(/OS (\d+)_(\d+)/);
            return match ? `${match[1]}.${match[2]}` : 'Unknown';
          })(),
          
          // App State
          isStandalone: (window.navigator as any).standalone,
          displayMode: window.matchMedia('(display-mode: standalone)').matches ? 'standalone' : 'browser',
          
          // Notification Support
          hasNotification: 'Notification' in window,
          hasServiceWorker: 'serviceWorker' in navigator,
          notificationPermission: 'Notification' in window ? Notification.permission : 'N/A',
          
          // Document State
          documentFocus: document.hasFocus(),
          documentVisibility: document.visibilityState,
          
          // URL Info
          currentURL: window.location.href,
          origin: window.location.origin,
          
          // PWA Detection
          isPWA: window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone,
          
          // Timestamp
          timestamp: new Date().toLocaleTimeString()
        };
        
        setDebugInfo(info);
      };

      gatherDebugInfo();
      
      // Update info every 5 seconds
      const interval = setInterval(gatherDebugInfo, 5000);
      return () => clearInterval(interval);
    }
  }, []);

  const testNotificationPermission = async () => {
    if ('Notification' in window) {
      try {
        console.log('Testing notification permission...');
        const permission = await Notification.requestPermission();
        console.log('Permission result:', permission);
        
        // Update debug info
        setDebugInfo(prev => ({
          ...prev,
          notificationPermission: permission,
          lastPermissionTest: new Date().toLocaleTimeString(),
          permissionTestResult: permission
        }));
      } catch (error) {
        console.error('Permission test error:', error);
        setDebugInfo(prev => ({
          ...prev,
          permissionTestError: (error as Error).message,
          lastPermissionTest: new Date().toLocaleTimeString()
        }));
      }
    }
  };

  if (!isVisible || !debugInfo) {
    return null;
  }

  return (
    <Card className="bg-orange-50 border-orange-200 mb-4">
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-orange-800">
          📱 iOS Safari Debug Panel
        </h3>
        
        <div className="grid grid-cols-1 gap-2 text-sm">
          <div className="bg-white p-2 rounded border">
            <strong>iOS Version:</strong> {debugInfo.iOSVersion}
          </div>
          
          <div className={`p-2 rounded border ${debugInfo.isPWA ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            <strong>PWA Mode:</strong> {debugInfo.isPWA ? '✅ YES' : '❌ NO'}
          </div>
          
          <div className={`p-2 rounded border ${debugInfo.isStandalone ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            <strong>Standalone:</strong> {debugInfo.isStandalone ? '✅ YES' : '❌ NO'}
          </div>
          
          <div className="bg-white p-2 rounded border">
            <strong>Display Mode:</strong> {debugInfo.displayMode}
          </div>
          
          <div className={`p-2 rounded border ${debugInfo.notificationPermission === 'granted' ? 'bg-green-100 text-green-800' : debugInfo.notificationPermission === 'denied' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
            <strong>Permission:</strong> {debugInfo.notificationPermission}
          </div>
          
          <div className="bg-white p-2 rounded border">
            <strong>Has Notification API:</strong> {debugInfo.hasNotification ? '✅ YES' : '❌ NO'}
          </div>
          
          <div className="bg-white p-2 rounded border">
            <strong>Has Service Worker:</strong> {debugInfo.hasServiceWorker ? '✅ YES' : '❌ NO'}
          </div>
          
          {debugInfo.permissionTestResult && (
            <div className="bg-blue-100 p-2 rounded border text-blue-800">
              <strong>Last Permission Test:</strong> {debugInfo.permissionTestResult} at {debugInfo.lastPermissionTest}
            </div>
          )}
          
          {debugInfo.permissionTestError && (
            <div className="bg-red-100 p-2 rounded border text-red-800">
              <strong>Permission Error:</strong> {debugInfo.permissionTestError}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Button 
            onClick={testNotificationPermission}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white text-sm"
          >
            🧪 Test Permission Request
          </Button>
          
          <div className="text-xs text-orange-700">
            <strong>Key Requirements for iOS Safari:</strong>
            <ul className="list-disc ml-4 mt-1">
              <li>iOS 16.4+ ✅</li>
              <li>PWA Mode: {debugInfo.isPWA ? '✅' : '❌ Open from home screen!'}</li>
              <li>Standalone: {debugInfo.isStandalone ? '✅' : '❌ Must be standalone!'}</li>
              <li>Permission: {debugInfo.notificationPermission === 'granted' ? '✅' : '❌ Not granted'}</li>
            </ul>
          </div>
        </div>
      </div>
    </Card>
  );
} 