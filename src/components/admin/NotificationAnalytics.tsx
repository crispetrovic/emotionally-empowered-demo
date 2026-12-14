'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import logger from '@/utils/logger';

interface NotificationAnalytics {
  totalNotifications: number;
  completedNotifications: number;
  failedNotifications: number;
  totalSent: number;
  totalFailed: number;
  totalClicks: number;
  averageClickRate: number;
  successRate: number;
  scheduledNotifications: number;
  manualNotifications: number;
  recentNotifications: Array<{
    id: string;
    title: string;
    message: string;
    type: string;
    subType?: string;
    timezoneGroup?: string;
    sentAt: any;
    sentBy?: string;
    status: string;
    targetUserCount: number;
    successCount: number;
    failureCount: number;
    clickCount: number;
    clickRate: string;
    clickDetails?: Array<{
      userId: string;
      userEmail: string;
      clickedAt: string;
      userAgent: string;
      referer: string;
      platform?: string;
    }>;
    userEmails?: string[]; // For backward compatibility
    clickedUserEmails?: string[]; // [2025-06-25] Phase 3 Fix: Users who clicked
    targetUserEmails?: string[]; // [2025-06-25] Phase 3 Fix: Users who received notification
    hasEmailData?: boolean; // [2025-06-25] Phase 3 Fix: Indicator for enhanced display
  }>;
  dateRange: {
    startDate: string;
    endDate: string;
    days: number;
  };
  pagination: {
    currentPage: number;
    totalPages: number;
    totalRecords: number;
    recordsPerPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface NotificationAnalyticsProps {
  className?: string;
}

// [2025-06-28] Add modal state interface for recipient and click details
interface ModalData {
  notificationId: string;
  title: string;
  recipients: Array<{
    email: string;
    received: boolean;
  }>;
  clicks: Array<{
    email: string;
    clickedAt: string;
    platform?: string;
  }>;
}

export default function NotificationAnalytics({ className = '' }: NotificationAnalyticsProps) {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<NotificationAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(7);
  const [currentPage, setCurrentPage] = useState(1);
  
  // [2025-06-28] Add modal state for recipient and click details
  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState<ModalData | null>(null);

  // [2025-07-01] Add row selection state for delete functionality
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

  const fetchAnalytics = async () => {
    if (!user) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      // [2025-06-28] Get auth token for admin API access
      const authToken = await user.getIdToken();
      
      const response = await fetch(`/api/admin/notification-analytics?days=${days}&page=${currentPage}&limit=10`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}` // [2025-06-28] Add required auth header
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const safeAnalytics = {
          totalNotifications: 0,
          completedNotifications: 0,
          failedNotifications: 0,
          totalSent: 0,
          totalFailed: 0,
          totalClicks: 0,
          averageClickRate: 0,
          successRate: 0,
          scheduledNotifications: 0,
          manualNotifications: 0,
          recentNotifications: [],
          dateRange: {
            startDate: new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString(),
            endDate: new Date().toISOString(),
            days: days
          },
          pagination: {
            currentPage: 1,
            totalPages: 0,
            totalRecords: 0,
            recordsPerPage: 10,
            hasNextPage: false,
            hasPreviousPage: false
          },
          ...data.analytics
        };
        
        setAnalytics(safeAnalytics);
        // [2025-07-01] Clear selections when data refreshes
        setSelectedRows(new Set());
        
        logger.info('Notification analytics loaded', { 
          context: 'NotificationAnalytics',
          totalNotifications: safeAnalytics.totalNotifications
        });
      } else {
        setError(data.error || 'Failed to load analytics');
        logger.error('Failed to load notification analytics', new Error(data.error), { 
          context: 'NotificationAnalytics' 
        });
      }
    } catch (err) {
      const errorMessage = 'Failed to fetch notification analytics';
      setError(errorMessage);
      logger.error(errorMessage, err as Error, { context: 'NotificationAnalytics' });
      
      const defaultAnalytics = {
        totalNotifications: 0,
        completedNotifications: 0,
        failedNotifications: 0,
        totalSent: 0,
        totalFailed: 0,
        totalClicks: 0,
        averageClickRate: 0,
        successRate: 0,
        scheduledNotifications: 0,
        manualNotifications: 0,
        recentNotifications: [],
        dateRange: {
          startDate: new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString(),
          endDate: new Date().toISOString(),
          days: days
        },
        pagination: {
          currentPage: 1,
          totalPages: 0,
          totalRecords: 0,
          recordsPerPage: 10,
          hasNextPage: false,
          hasPreviousPage: false
        }
      };
      setAnalytics(defaultAnalytics);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [user, days, currentPage]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [days]);

  // [2025-07-01] Row selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (!analytics) return;
    
    if (checked) {
      const allIds = new Set(analytics.recentNotifications.map(n => n.id));
      setSelectedRows(allIds);
    } else {
      setSelectedRows(new Set());
    }
  };

  const handleRowSelect = (notificationId: string, checked: boolean) => {
    const newSelection = new Set(selectedRows);
    if (checked) {
      newSelection.add(notificationId);
    } else {
      newSelection.delete(notificationId);
    }
    setSelectedRows(newSelection);
  };

  const isAllSelected = analytics?.recentNotifications && analytics.recentNotifications.length > 0 && 
    selectedRows.size === analytics.recentNotifications.length &&
    analytics.recentNotifications.every(n => selectedRows.has(n.id));

  const isPartiallySelected = selectedRows.size > 0 && !isAllSelected;

  // [2025-07-01] Delete selected notifications
  const handleDeleteSelected = async () => {
    if (!user || selectedRows.size === 0) return;

    setIsDeleting(true);
    setError(null);

    try {
      const authToken = await user.getIdToken();
      const notificationIds = Array.from(selectedRows);

      const response = await fetch('/api/admin/delete-notifications', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          notificationIds
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        logger.info('Notifications deleted successfully', {
          context: 'NotificationAnalytics',
          deletedCount: data.deletedCount,
          skippedCount: data.skippedCount
        });

        // Clear selections and refresh data
        setSelectedRows(new Set());
        setShowDeleteConfirmation(false);
        await fetchAnalytics();

        // Show success message (you might want to add a toast here)
        if (data.skippedCount > 0) {
          setError(`Deleted ${data.deletedCount} notifications. ${data.skippedCount} notifications could not be deleted.`);
        }
      } else {
        setError(data.error || 'Failed to delete notifications');
        logger.error('Failed to delete notifications', new Error(data.error), {
          context: 'NotificationAnalytics'
        });
      }
    } catch (err) {
      const errorMessage = 'Failed to delete notifications';
      setError(errorMessage);
      logger.error(errorMessage, err as Error, { context: 'NotificationAnalytics' });
    } finally {
      setIsDeleting(false);
    }
  };

  // [2025-06-28] Function to open modal with recipient and click details
  const openRecipientsClicksModal = (notification: any) => {
    const recipients = (notification.targetUserEmails || []).map((email: string) => ({
      email,
      received: true
    }));

    const clicks = (notification.clickDetails || []).map((click: any) => ({
      email: click.userEmail || 'Unknown',
      clickedAt: click.clickedAt,
      platform: click.platform || 'Unknown' // [2025-06-28] Add platform info for device context
    }));

    setModalData({
      notificationId: notification.id,
      title: notification.title,
      recipients,
      clicks
    });
    setShowModal(true);
  };

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    
    try {
      // [2025-06-28] With API fix, dates should now be ISO strings or proper Date objects
      const dateObj = new Date(date);
      
      // Validate the date
      if (isNaN(dateObj.getTime())) {
        return 'Invalid Date';
      }
      
      return dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (error) {
      return 'Parse Error';
    }
  };

  // [2025-06-28] Helper function to get device icon for platform
  const getPlatformIcon = (platform: string) => {
    switch (platform?.toLowerCase()) {
      case 'ios':
        return '📱'; // iPhone
      case 'android':
        return '🤖'; // Android
      case 'macos':
        return '💻'; // Mac
      case 'web':
      case 'desktop':
        return '🖥️'; // Desktop
      default:
        return '❓'; // Unknown
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      case 'sending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  if (!user) {
    return (
      <div className={`p-6 ${className}`}>
        <p className="text-gray-600 dark:text-gray-300">
          Please log in to view notification analytics.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={`p-6 ${className}`}>
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner />
          <span className="ml-2 text-gray-600 dark:text-gray-300">Loading analytics...</span>
        </div>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className={`p-6 ${className}`}>
        <Card className="p-6 border-red-200 dark:border-red-800">
          <div className="text-red-600 dark:text-red-400">
            <h3 className="font-semibold mb-2">Error Loading Analytics</h3>
            <p>{error}</p>
            <Button 
              onClick={fetchAnalytics} 
              variant="secondary" 
              size="sm" 
              className="mt-4"
            >
              Try Again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className={`p-6 ${className}`}>
        <p className="text-gray-600 dark:text-gray-300">No analytics data available.</p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* [2025-07-01] Delete Confirmation Modal */}
      {showDeleteConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Confirm Deletion
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Are you sure you want to delete {selectedRows.size} selected notification{selectedRows.size !== 1 ? 's' : ''}? 
                This action cannot be undone and will permanently remove the notification records from the database.
              </p>
              <div className="flex justify-end space-x-3">
                <Button
                  onClick={() => setShowDeleteConfirmation(false)}
                  variant="secondary"
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDeleteSelected}
                  variant="primary"
                  disabled={isDeleting}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {isDeleting ? (
                    <>
                      <LoadingSpinner />
                      <span className="ml-2">Deleting...</span>
                    </>
                  ) : (
                    'Delete'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* [2025-06-28] Modal overlay for recipient and click details */}
      {showModal && modalData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  Recipients & Clicks Details
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl"
                >
                  ×
                </button>
              </div>
              
              <div className="mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  {modalData.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Notification ID: {modalData.notificationId}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recipients Section */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center">
                    📧 Recipients ({modalData.recipients.length})
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {modalData.recipients.length > 0 ? (
                      modalData.recipients.map((recipient, index) => (
                        <div 
                          key={`recipient-${index}`}
                          className="bg-blue-50 dark:bg-blue-900/20 px-3 py-2 rounded border text-sm"
                        >
                          <div className="font-medium text-blue-900 dark:text-blue-100">
                            {recipient.email}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            ✅ Delivered
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 dark:text-gray-400 text-sm">No recipients data</p>
                    )}
                  </div>
                </div>

                {/* Clicks Section */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center">
                    👆 Clicks ({modalData.clicks.length})
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {modalData.clicks.length > 0 ? (
                      modalData.clicks.map((click, index) => (
                        <div 
                          key={`click-${index}`}
                          className="bg-green-50 dark:bg-green-900/20 px-3 py-2 rounded border text-sm"
                        >
                          <div className="font-medium text-green-900 dark:text-green-100">
                            {click.email}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
                            <span>{formatDate(click.clickedAt)}</span>
                            {click.platform && (
                              <span className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">
                                {getPlatformIcon(click.platform)}
                                <span className="text-xs">{click.platform}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 dark:text-gray-400 text-sm">No clicks yet</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <Button
                  onClick={() => setShowModal(false)}
                  variant="secondary"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          📊 Push Notification Analytics
        </h2>
        <div className="flex items-center space-x-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Time Range:
          </label>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value={1}>Last 24 Hours</option>
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 90 Days</option>
          </select>
        </div>
      </div>

      {/* Error message display */}
      {error && (
        <Card className="p-4 border-red-200 dark:border-red-800">
          <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {analytics.totalNotifications}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Total Sent</div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {analytics.totalSent.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Users Reached</div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {analytics.totalClicks}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Total Clicks</div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {analytics.averageClickRate}%
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Click Rate</div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {analytics.scheduledNotifications || 0}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Scheduled Daily</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Morning & Evening Reminders
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">
              {analytics.manualNotifications || 0}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Manual Admin</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Admin-triggered Notifications
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {analytics.totalClicks || 0}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Total Clicks</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              All notification clicks
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {analytics.averageClickRate?.toFixed(1) || '0.0'}%
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Avg Click Rate</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Across all notifications
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Recent Notifications
          </h3>
          <div className="flex items-center space-x-4">
            {/* [2025-07-01] Delete selected button */}
            {selectedRows.size > 0 && (
              <Button
                onClick={() => setShowDeleteConfirmation(true)}
                variant="primary"
                size="sm"
                className="bg-red-600 hover:bg-red-700 text-white"
                disabled={isDeleting}
              >
                🗑️ Delete Selected ({selectedRows.size})
              </Button>
            )}
            
            {analytics.pagination && analytics.pagination.totalPages > 1 && (
              <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
                <span>Page {analytics.pagination.currentPage} of {analytics.pagination.totalPages}</span>
                <Button
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={!analytics.pagination.hasPreviousPage}
                  variant="secondary"
                  size="sm"
                >
                  ←
                </Button>
                <Button
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={!analytics.pagination.hasNextPage}
                  variant="secondary"
                  size="sm"
                >
                  →
                </Button>
              </div>
            )}
          </div>
        </div>
        
        {analytics.recentNotifications.length === 0 ? (
          <p className="text-gray-600 dark:text-gray-300 text-center py-8">
            No notifications found in the selected time range.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300 w-12">
                    {/* [2025-07-01] Select all checkbox */}
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(input) => {
                        if (input) input.indeterminate = isPartiallySelected;
                      }}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Title</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Type</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Sent At</th>
                  <th className="text-center py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Status</th>
                  <th className="text-center py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Sent</th>
                  <th className="text-center py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Clicks</th>
                  <th className="text-center py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Rate</th>
                  <th className="text-center py-2 px-3 font-medium text-gray-700 dark:text-gray-300">Recipients & Clicks</th>
                </tr>
              </thead>
              <tbody>
                {analytics.recentNotifications.map((notification) => (
                  <tr key={notification.id} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-3 px-3">
                      {/* [2025-07-01] Individual row checkbox */}
                      <input
                        type="checkbox"
                        checked={selectedRows.has(notification.id)}
                        onChange={(e) => handleRowSelect(notification.id, e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-gray-900 dark:text-gray-100">
                        {notification.title}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {notification.message}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-sm text-gray-900 dark:text-gray-100">
                        {notification.type === 'scheduled_daily' ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                            📅 {notification.subType === 'morning' ? '🌅 Morning' : '🌙 Evening'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400">
                            👤 Manual
                          </span>
                        )}
                      </div>
                      {notification.timezoneGroup && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {notification.timezoneGroup.replace('_', ' ')}
                        </div>
                      )}
                      {notification.sentBy && notification.sentBy !== 'system' && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          By: {notification.sentBy.substring(0, 8)}...
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-300">
                      {formatDate(notification.sentAt)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(notification.status)}`}>
                        {notification.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center text-gray-900 dark:text-gray-100">
                      <div className="font-medium">{notification.successCount}</div>
                      {notification.failureCount > 0 && (
                        <div className="text-xs text-red-600 dark:text-red-400">
                          {notification.failureCount} failed
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center text-gray-900 dark:text-gray-100">
                      <div className="font-medium">{notification.clickCount}</div>
                    </td>
                    <td className="py-3 px-3 text-center text-gray-900 dark:text-gray-100">
                      {notification.clickRate}%
                    </td>
                    <td className="py-3 px-3 text-center">
                      {/* [2025-06-28] Clickable recipients and clicks button */}
                      {notification.hasEmailData ? (
                        <button
                          onClick={() => openRecipientsClicksModal(notification)}
                          className="bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 px-3 py-2 rounded-lg text-sm transition-colors border border-blue-200 dark:border-blue-800"
                        >
                          <div className="text-blue-600 dark:text-blue-400 font-medium">
                            📧 {(notification.targetUserEmails || []).length} sent
                          </div>
                          <div className="text-green-600 dark:text-green-400 font-medium">
                            👆 {notification.clickCount} clicked
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Click to view details
                          </div>
                        </button>
                      ) : (
                        <span className="text-gray-400 dark:text-gray-500">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex justify-center space-x-4">
        <Button onClick={fetchAnalytics} variant="secondary" size="sm">
          🔄 Refresh Analytics
        </Button>
      </div>
    </div>
  );
} 