'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface AdminNotificationSenderProps {
  className?: string;
}

export default function AdminNotificationSender({ className = '' }: AdminNotificationSenderProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [result, setResult] = useState<{ success: boolean; message: string; details?: any } | null>(null);

  const handleSendNotification = async () => {
    if (!user || !title.trim() || !message.trim()) {
      setResult({
        success: false,
        message: 'Please fill in both title and message fields'
      });
      return;
    }

    try {
      setIsSending(true);
      setResult(null);

      const authToken = await user.getIdToken();
      const response = await fetch('/api/admin/send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim()
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setResult({
          success: true,
          message: `Notification sent successfully!`,
          details: data
        });
        // Clear form on success
        setTitle('');
        setMessage('');
      } else {
        setResult({
          success: false,
          message: data.error || 'Failed to send notification'
        });
      }
    } catch (error) {
      console.error('Error sending notification:', error);
      setResult({
        success: false,
        message: 'Failed to send notification. Please try again.'
      });
    } finally {
      setIsSending(false);
      setCountdown(0);
    }
  };



  return (
    <div className={`space-y-4 ${className}`}>


      {/* Notification Form */}
      <div className="space-y-4">
        <div>
          <label htmlFor="notification-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 theme-transition">
            Notification Title
          </label>
          <input
            id="notification-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={isSending}
            placeholder="Enter notification title..."
            className="w-full px-3 py-2 bg-gray-50 dark:bg-dark-input border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-900 dark:text-gray-100 theme-transition"
            maxLength={100}
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 theme-transition">
            {title.length}/100 characters
          </p>
        </div>

        <div>
          <label htmlFor="notification-message" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 theme-transition">
            Notification Message
          </label>
          <textarea
            id="notification-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={isSending}
            placeholder="Enter notification message..."
            rows={4}
            className="w-full px-3 py-2 bg-gray-50 dark:bg-dark-input border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-900 dark:text-gray-100 theme-transition resize-vertical"
            maxLength={500}
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 theme-transition">
            {message.length}/500 characters
          </p>
        </div>



        {/* Send Button */}
        <div className="flex justify-center">
          <Button
            onClick={handleSendNotification}
            disabled={isSending || !title.trim() || !message.trim()}
            className="bg-red-600 hover:bg-red-700 text-white px-6 py-2"
          >
            {isSending ? (
              <div className="flex items-center space-x-2">
                <LoadingSpinner size="sm" />
                <span>Sending...</span>
              </div>
            ) : (
              '📢 Send to All Users'
            )}
          </Button>
        </div>

        {/* Warning */}
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 theme-transition">
          <p className="text-yellow-800 dark:text-yellow-200 text-sm theme-transition">
            <strong>⚠️ Warning:</strong> This will send a push notification to ALL users who have notifications enabled. Use with caution.
          </p>
        </div>
      </div>

      {/* Result Display */}
      {result && (
        <div className={`p-4 rounded-lg border theme-transition ${
          result.success 
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
        }`}>
          <p className={`font-medium theme-transition ${
            result.success 
              ? 'text-green-800 dark:text-green-200'
              : 'text-red-800 dark:text-red-200'
          }`}>
            {result.success ? '✅ Success!' : '❌ Error'}
          </p>
          <p className={`text-sm mt-1 theme-transition ${
            result.success 
              ? 'text-green-700 dark:text-green-300'
              : 'text-red-700 dark:text-red-300'
          }`}>
            {result.message}
          </p>
          {result.details && result.success && (
            <div className="mt-2 text-xs text-green-600 dark:text-green-400 theme-transition">
              <p>Sent to: {result.details.sentCount || 0} users</p>
              <p>Failed: {result.details.failedCount || 0} users</p>
              {result.details.notificationId && (
                <p>Tracking ID: {result.details.notificationId}</p>
              )}
              {result.details.trackingEnabled && (
                <p>✅ Click tracking enabled</p>
              )}
              {result.details.uniqueTokens && (
                <p>Unique tokens processed: {result.details.uniqueTokens}</p>
              )}
              {result.details.totalUsersProcessed && (
                <p>Total users in database: {result.details.totalUsersProcessed}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
} 