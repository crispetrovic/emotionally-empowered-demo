'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/hooks/useNotifications';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface NotificationOnboardingProps {
  className?: string;
}

export default function NotificationOnboarding({ className = '' }: NotificationOnboardingProps) {
  const { user } = useAuth();
  const { enableNotifications, isLoading } = useNotifications();
  const [step, setStep] = useState<'initial' | 'timezone' | 'confirmation' | 'hidden'>('initial');
  const [selectedTimezone, setSelectedTimezone] = useState('');
  const [isEnabling, setIsEnabling] = useState(false);
  const [isUpdatingTimezone, setIsUpdatingTimezone] = useState(false);

  // Check if FCM is available in this environment
  const isFCMAvailable = () => {
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
    return !!vapidKey;
  };

  // Check if user has already completed this onboarding
  useEffect(() => {
    const hasCompletedNotificationOnboarding = localStorage.getItem('notificationOnboardingCompleted');
    if (hasCompletedNotificationOnboarding === 'true') {
      setStep('hidden');
    }
  }, []);

  // Hide component if user is not authenticated or FCM is not available
  if (!user || step === 'hidden' || !isFCMAvailable()) {
    return null;
  }

  const handleEnableNotifications = async () => {
    try {
      setIsEnabling(true);
      const result = await enableNotifications();
      
      if (result.success) {
        // Get user's current timezone or default to system timezone
        const userTimezone = localStorage.getItem('userTimezone') || 
          Intl.DateTimeFormat().resolvedOptions().timeZone;
        setSelectedTimezone(userTimezone);
        setStep('timezone');
      } else {
        console.error('Failed to enable notifications:', result.error);
        // Could show an error message here if needed
      }
    } catch (error) {
      console.error('Error enabling notifications:', error);
    } finally {
      setIsEnabling(false);
    }
  };

  const handleTimezoneChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newTimezone = e.target.value;
    setSelectedTimezone(newTimezone);
  };

  const handleSetTimezone = async () => {
    if (!selectedTimezone) return;
    
    try {
      setIsUpdatingTimezone(true);
      
      // Update localStorage
      localStorage.setItem('userTimezone', selectedTimezone);
      
      // Update Firestore
      if (user) {
        await updateDoc(doc(db, 'users', user.uid), { 
          timezone: selectedTimezone 
        });
      }
      
      // Show confirmation message
      setStep('confirmation');
      
      // Mark onboarding as completed
      localStorage.setItem('notificationOnboardingCompleted', 'true');
      
      // Hide component after 5 seconds
      setTimeout(() => {
        setStep('hidden');
      }, 5000);
      
    } catch (error) {
      console.error('Failed to update timezone:', error);
    } finally {
      setIsUpdatingTimezone(false);
    }
  };

  if (step === 'initial') {
    return (
      <Card className={`${className} theme-transition space-y-4`}>
        {/* Why notifications help section */}
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg theme-transition">
          <p className="text-blue-800 dark:text-blue-200 text-sm theme-transition">
            <strong>💡 Why notifications help:</strong>
          </p>
          <ul className="text-blue-700 dark:text-blue-300 text-sm mt-2 ml-4 space-y-1 theme-transition">
            <li>• Build consistent emotional awareness habits</li>
            <li>• Gentle reminders to check in with yourself</li>
            <li>• Improve your emotional intelligence over time</li>
          </ul>
          <p className="text-blue-700 dark:text-blue-300 text-sm mt-2 theme-transition">
            <strong>🔒 Privacy:</strong> We only send helpful reminders, never spam.
          </p>
        </div>

        {/* Status Display */}
        <div className="p-4 rounded-lg border bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 theme-transition">
          <h3 className="text-lg font-semibold text-blue-600 theme-transition">
            🔔 Enable Daily Reminders
          </h3>
          <p className="text-gray-600 dark:text-gray-300 text-sm mt-1 theme-transition">
            Keep your emotional empowerment journey on track with gentle push notification reminders.
          </p>
        </div>

        {/* Action Button */}
        <div className="space-y-3 flex justify-center">
          <Button
            onClick={handleEnableNotifications}
            disabled={isEnabling || isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2"
          >
            {isEnabling || isLoading ? (
              <div className="flex items-center justify-center space-x-2">
                <LoadingSpinner size="sm" />
                <span>Setting up notifications...</span>
              </div>
            ) : (
              '🔔 Enable push notifications'
            )}
          </Button>
        </div>
      </Card>
    );
  }

  if (step === 'timezone') {
    return (
      <Card className={`${className} theme-transition space-y-4`}>
        {/* Status Display */}
        <div className="p-4 rounded-lg border bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 theme-transition">
          <h3 className="text-lg font-semibold text-purple-600 dark:text-purple-400 theme-transition">
            🕐 Verify your timezone
          </h3>
          <p className="text-gray-600 dark:text-gray-300 text-sm mt-1 theme-transition">
            Select your timezone to receive reminders at the right time.
          </p>
        </div>

        {/* Timezone Selection */}
        <div className="space-y-3">
          <div>
            <label htmlFor="timezone-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 theme-transition">
              Timezone
            </label>
            <select
              id="timezone-select"
              value={selectedTimezone}
              onChange={handleTimezoneChange}
              disabled={isUpdatingTimezone}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-dark-input border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-900 dark:text-gray-100 theme-transition"
            >
              <option value="America/New_York">Eastern Time</option>
              <option value="America/Chicago">Central Time</option>
              <option value="America/Denver">Mountain Time</option>
              <option value="America/Los_Angeles">Pacific Time</option>
              <option value="America/Anchorage">Alaska Time</option>
              <option value="Pacific/Honolulu">Hawaii Time</option>
            </select>
          </div>

          {/* Set Timezone Button */}
          <div className="flex justify-center">
            <Button
              onClick={handleSetTimezone}
              disabled={isUpdatingTimezone || !selectedTimezone}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 text-sm rounded-full"
            >
              {isUpdatingTimezone ? (
                <div className="flex items-center space-x-2">
                  <LoadingSpinner size="sm" />
                  <span>Setting timezone...</span>
                </div>
              ) : (
                'Set timezone'
              )}
            </Button>
          </div>

          {/* Loading State */}
          {isUpdatingTimezone && (
            <div className="flex items-center justify-center space-x-2 p-2">
              <LoadingSpinner size="sm" />
              <span className="text-sm text-gray-600 dark:text-gray-400 theme-transition">
                Updating timezone...
              </span>
            </div>
          )}
        </div>
      </Card>
    );
  }

  if (step === 'confirmation') {
    return (
      <Card className={`${className} theme-transition bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800`}>
        <div className="flex items-center">
          <span className="text-green-600 dark:text-green-400 mr-2">✅</span>
          <p className="text-green-800 dark:text-green-200 text-sm theme-transition">
            Your timezone and push notification preferences can be changed at any time on the settings page.
          </p>
        </div>
      </Card>
    );
  }

  return null;
} 