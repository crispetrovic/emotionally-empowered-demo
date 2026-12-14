'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/hooks/useNotifications';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AddTestEntries from '@/components/home/AddTestEntries';
import AuthDebugButton from '@/components/auth/AuthDebugButton';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { toast } from 'react-hot-toast';
import AdminNotificationSender from '@/components/admin/AdminNotificationSender';
import NotificationAnalytics from '@/components/admin/NotificationAnalytics';

import ErrorBoundary from '@/components/layout/ErrorBoundary';

interface AdminLink {
  title: string;
  description: string;
  href: string;
  icon: string;
}

export default function AdminDashboard() {
  const { user, isAdmin, loading, logout } = useAuth();
  const router = useRouter();
  
  // Initialize notifications to enable foreground message listener
  const { canShowNotifications } = useNotifications();
  
  const [tokenVersion, setTokenVersion] = useState<string | null>(null);
  // [2024-06-09] State for admin/dev tools moved from settings page
  const [isResetting, setIsResetting] = useState(false);
  const [isBackdatingLesson1, setIsBackdatingLesson1] = useState(false);
  const [isBackdatingLesson2, setIsBackdatingLesson2] = useState(false);
  const [isResettingLesson3, setIsResettingLesson3] = useState(false);
  const [isBackdatingLesson3, setIsBackdatingLesson3] = useState(false);
  const [isResettingEntries, setIsResettingEntries] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [loadingDev, setLoading] = useState(false);
  const [isDeveloperToolsExpanded, setIsDeveloperToolsExpanded] = useState(false);
  const [isAdminInfoExpanded, setIsAdminInfoExpanded] = useState(false);
  const [isAdminToolsExpanded, setIsAdminToolsExpanded] = useState(false);
  const [isPushNotificationsExpanded, setIsPushNotificationsExpanded] = useState(false);
  const [isNotificationAnalyticsExpanded, setIsNotificationAnalyticsExpanded] = useState(false);

  // [2024-06-09] Auto-redirect non-admins to home. This prevents unauthorized users from ever seeing the admin page. See project discussion.
  useEffect(() => {
    if (!loading && user && !isAdmin) {
      router.replace('/');
    }
  }, [loading, user, isAdmin, router]);

  useEffect(() => {
    // Get the token version/timestamp to show when claims were last refreshed
    const getTokenTimestamp = async () => {
      if (user) {
        try {
          const tokenResult = await user.getIdTokenResult();
          // Convert issued time to human readable format
          const issueDate = new Date(tokenResult.issuedAtTime);
          setTokenVersion(issueDate.toLocaleString());
        } catch (error) {
          console.error('Error getting token details:', error);
        }
      }
    };
    
    getTokenTimestamp();
  }, [user]);

  // Admin section links
  const adminLinks: AdminLink[] = [
    {
      title: 'Content Manager',
      description: 'Manage app content, articles, and resources',
      href: '/admin/content-manager',
      icon: '📝'
    },
    {
      title: 'Admin Auth Check',
      description: 'Verify your admin credentials and token claims',
      href: '/admin/auth-check',
      icon: '🔒'
    },
    {
      title: 'Reset Subscription',
      description: 'Reset user subscription status',
      href: '/admin/reset-subscription',
      icon: '💳'
    }
  ];

  // [2024-06-09] Handlers for admin/dev tools moved from settings page
  const handleResetSubscription = async () => {
    if (!confirm('Are you sure you want to reset your subscription? This will cancel any active subscription in Stripe.')) {
      return;
    }
    try {
      setIsResetting(true);
      if (!user) {
        throw new Error('User not authenticated');
      }
      const token = await user.getIdToken();
      const response = await fetch('/api/user/reset-my-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error('Failed to reset subscription');
      }
      toast.success('Successfully reset subscription');
      router.refresh();
    } catch (error) {
      console.error('Error resetting subscription:', error);
      toast.error('Failed to reset subscription');
    } finally {
      setIsResetting(false);
    }
  };

  const handleBackdateLesson1Click = async () => {
    if (!user) {
      toast.error('Please log in to backdate completions');
      return;
    }
    if (window.confirm('This will add 6 backdated completions for Lesson 1. Continue?')) {
      try {
        setIsBackdatingLesson1(true);
        const token = await user.getIdToken();
        const response = await fetch('/api/admin/backdate-challenges', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ lessonId: 1 })
        });
        if (response.ok) {
          toast.success('Successfully added 6 backdated completions for Lesson 1');
          router.refresh();
        } else {
          toast.error('Failed to backdate Lesson 1 completions');
        }
      } catch (error) {
        console.error('Error backdating Lesson 1:', error);
        toast.error('Error backdating Lesson 1 completions');
      } finally {
        setIsBackdatingLesson1(false);
      }
    }
  };

  const handleBackdateLesson2Click = async () => {
    if (!user) {
      toast.error('Please log in to backdate completions');
      return;
    }
    if (window.confirm('This will add 6 backdated completions for Lesson 2. Continue?')) {
      try {
        setIsBackdatingLesson2(true);
        const token = await user.getIdToken();
        const response = await fetch('/api/admin/backdate-challenges', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ lessonId: 2 })
        });
        if (response.ok) {
          toast.success('Successfully added 6 backdated completions for Lesson 2');
          router.refresh();
        } else {
          toast.error('Failed to backdate Lesson 2 completions');
        }
      } catch (error) {
        console.error('Error backdating Lesson 2:', error);
        toast.error('Error backdating Lesson 2 completions');
      } finally {
        setIsBackdatingLesson2(false);
      }
    }
  };

  const handleBackdateLesson3Click = async () => {
    if (!user) {
      toast.error('Please log in to backdate completions');
      return;
    }
    if (window.confirm('This will add a completion for Lesson 3. Continue?')) {
      try {
        setIsBackdatingLesson3(true);
        const token = await user.getIdToken();
        const response = await fetch('/api/admin/backdate-challenges', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ lessonId: 3 })
        });
        if (response.ok) {
          toast.success('Successfully added a completion for Lesson 3');
          router.refresh();
        } else {
          toast.error('Failed to backdate Lesson 3 completion');
        }
      } catch (error) {
        console.error('Error backdating Lesson 3:', error);
        toast.error('Error backdating Lesson 3 completion');
      } finally {
        setIsBackdatingLesson3(false);
      }
    }
  };

  const handleResetLesson1 = async () => {
    if (!confirm("Are you sure you want to reset all Lesson 1 completions? This will remove all completion data.")) {
      return;
    }
    setIsResetting(true);
    try {
      if (!user) {
        throw new Error('No user found');
      }
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/reset-lesson-completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ lessonId: 1 })
      });
      if (response.ok) {
        toast.success('Successfully reset all Lesson 1 completions');
        router.refresh();
      } else {
        toast.error('Failed to reset Lesson 1 completions');
      }
    } catch (error) {
      console.error('Error resetting completions:', error);
      toast.error('Failed to reset Lesson 1 completions');
    }
    setIsResetting(false);
  };

  const handleResetLesson2 = async () => {
    if (!confirm("Are you sure you want to reset all Lesson 2 completions? This will remove all completion data.")) {
      return;
    }
    setIsResetting(true);
    try {
      if (!user) {
        throw new Error('No user found');
      }
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/reset-lesson-completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ lessonId: 2 })
      });
      if (response.ok) {
        toast.success('Successfully reset all Lesson 2 completions');
        router.refresh();
      } else {
        toast.error('Failed to reset Lesson 2 completions');
      }
    } catch (error) {
      console.error('Error resetting completions:', error);
      toast.error('Failed to reset Lesson 2 completions');
    }
    setIsResetting(false);
  };

  const handleResetLesson3 = async () => {
    if (!confirm("Are you sure you want to reset all Lesson 3 completions? This will remove all completion data.")) {
      return;
    }
    setIsResettingLesson3(true);
    try {
      if (!user) {
        throw new Error('No user found');
      }
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/reset-lesson-completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ lessonId: 3 })
      });
      if (response.ok) {
        toast.success('Successfully reset all Lesson 3 completions');
        router.refresh();
      } else {
        toast.error('Failed to reset Lesson 3 completions');
      }
    } catch (error) {
      console.error('Error resetting completions:', error);
      toast.error('Failed to reset Lesson 3 completions');
    }
    setIsResettingLesson3(false);
  };

  const handleResetLesson4 = async () => {
    if (!confirm("Are you sure you want to reset Lesson 4 completions? This will remove all completion data but not delete journal entries.")) {
      return;
    }
    setIsResetting(true);
    try {
      if (!user) {
        throw new Error('No user found');
      }
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/reset-lesson-completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ lessonId: 4 })
      });
      if (response.ok) {
        toast.success('Successfully reset Lesson 4 completions');
        router.refresh();
      } else {
        toast.error('Failed to reset Lesson 4 completions');
      }
    } catch (error) {
      console.error('Error resetting Lesson 4 completions:', error);
      toast.error('Failed to reset Lesson 4 completions');
    }
    setIsResetting(false);
  };

  const handleForceLesson4Completion = async () => {
    setProcessing(true);
    try {
      if (!user) {
        toast.error('You must be logged in');
        return;
      }
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/force-lesson4-completion', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (response.ok) {
        toast.success('Lesson 4 completion forced successfully');
        console.log('Lesson 4 completion data:', data);
      } else {
        toast.error(data.message || 'Failed to force lesson 4 completion');
      }
    } catch (error) {
      console.error('Error forcing lesson 4 completion:', error);
      toast.error('An error occurred');
    } finally {
      setProcessing(false);
    }
  };

  const handleResetLesson5 = async () => {
    if (!confirm("Are you sure you want to reset all Lesson 5 completions? This will remove all completion data.")) {
      return;
    }
    setIsResetting(true);
    try {
      if (!user) {
        throw new Error('No user found');
      }
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/reset-lesson-completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ lessonId: 5 })
      });
      if (response.ok) {
        toast.success('Successfully reset all Lesson 5 completions');
        router.refresh();
      } else {
        toast.error('Failed to reset Lesson 5 completions');
      }
    } catch (error) {
      console.error('Error resetting completions:', error);
      toast.error('Failed to reset Lesson 5 completions');
    }
    setIsResetting(false);
  };

  const handleResetEntries = async () => {
    if (!confirm("Are you sure you want to reset all your entries? This will permanently delete all journal entries.")) {
      return;
    }
    setIsResettingEntries(true);
    try {
      if (!user) {
        throw new Error('No user found');
      }
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/reset-entries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        toast.success(`Successfully reset all entries (${data.deletedEntries} deleted)`);
        router.refresh();
      } else {
        toast.error('Failed to reset entries');
      }
    } catch (error) {
      console.error('Error resetting entries:', error);
      toast.error('Failed to reset entries');
    } finally {
      setIsResettingEntries(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Admin Dashboard">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading admin dashboard...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout title="Admin Dashboard">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-red-600 mb-4">Not Authenticated</h2>
          <p className="mb-6">You need to be signed in to access the admin dashboard.</p>
          <Link href="/signin">
            <Button>Sign In</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  if (!isAdmin) {
    return (
      <Layout title="Admin Dashboard">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-red-600 mb-4">Access Denied</h2>
          <p className="mb-6">You do not have administrator privileges.</p>
          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-md mx-auto max-w-md">
            <p className="text-yellow-800">
              If you believe this is an error, please sign out and sign back in to refresh your permissions,
              or contact the system administrator.
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Admin Dashboard">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">Admin Dashboard</h1>
          
          <div className="flex items-center">
            <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium mr-3">
              Admin Access ✓
            </div>
            {tokenVersion && (
              <div className="text-sm text-gray-500">
                Last refreshed: {tokenVersion}
              </div>
            )}
            <Button 
              variant="secondary"
              size="sm"
              className="ml-auto"
              onClick={async () => {
                // Force token refresh
                await user.getIdToken(true);
                window.location.reload();
              }}
            >
              Refresh Token
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {adminLinks.map((link) => (
            <Link href={link.href} key={link.href} className="block">
              <Card className="p-6 h-full hover:shadow-md transition-shadow duration-200">
                <div className="flex items-center mb-3">
                  <span className="text-2xl mr-3">{link.icon}</span>
                  <h2 className="text-xl font-semibold">{link.title}</h2>
                </div>
                <p className="text-gray-600">{link.description}</p>
              </Card>
            </Link>
          ))}
        </div>
        
        <Card className="p-6 mb-8">
          <div 
            className="flex items-center justify-between cursor-pointer select-none"
            onClick={() => setIsAdminToolsExpanded(!isAdminToolsExpanded)}
          >
            <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 theme-transition">Admin Tools</h2>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {isAdminToolsExpanded ? 'Click to collapse' : 'Click to expand'}
              </span>
              <svg 
                className={`w-5 h-5 text-purple-700 dark:text-purple-400 transition-transform duration-200 ${isAdminToolsExpanded ? 'rotate-90' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
          
          {isAdminToolsExpanded && (
            <div className="space-y-4 mt-6">
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 theme-transition">Content Management</h3>
                <Button onClick={() => router.push('/admin/content-manager')} className="bg-purple-600 hover:bg-purple-700 text-white">Manage Lesson Content</Button>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 theme-transition">Subscription Tools</h3>
                <Button onClick={() => router.push('/admin/reset-subscription')} className="bg-purple-600 hover:bg-purple-700 text-white">Manage User Subscriptions</Button>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 theme-transition">Diagnostic Tools</h3>
                <AuthDebugButton className="mb-4" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 theme-transition">Test Data</h3>
                <AddTestEntries />
              </div>
            </div>
          )}
        </Card>
        
        <Card className="p-6 mb-8">
          <div 
            className="flex items-center justify-between cursor-pointer select-none"
            onClick={() => setIsPushNotificationsExpanded(!isPushNotificationsExpanded)}
          >
            <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 theme-transition">Push Notifications</h2>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {isPushNotificationsExpanded ? 'Click to collapse' : 'Click to expand'}
              </span>
              <svg 
                className={`w-5 h-5 text-purple-700 dark:text-purple-400 transition-transform duration-200 ${isPushNotificationsExpanded ? 'rotate-90' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
          
          {isPushNotificationsExpanded && (
            <div className="mt-6">
              <AdminNotificationSender />
            </div>
          )}
        </Card>
        

        
        <Card className="p-6 mb-8">
          <div 
            className="flex items-center justify-between cursor-pointer select-none"
            onClick={() => setIsNotificationAnalyticsExpanded(!isNotificationAnalyticsExpanded)}
          >
            <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 theme-transition">Notification Analytics</h2>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {isNotificationAnalyticsExpanded ? 'Click to collapse' : 'Click to expand'}
              </span>
              <svg 
                className={`w-5 h-5 text-purple-700 dark:text-purple-400 transition-transform duration-200 ${isNotificationAnalyticsExpanded ? 'rotate-90' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
          
          {isNotificationAnalyticsExpanded && (
            <div className="mt-6">
              <ErrorBoundary
                fallback={
                  <div className="text-center py-8">
                    <p className="text-red-600 dark:text-red-400 mb-4">
                      Failed to load notification analytics
                    </p>
                    <p className="text-gray-600 dark:text-gray-300 text-sm">
                      This feature requires the notification tracking system to be set up.
                    </p>
                  </div>
                }
              >
                <NotificationAnalytics />
              </ErrorBoundary>
            </div>
          )}
        </Card>
        

        
        <Card className="p-6 mb-8">
          <div 
            className="flex items-center justify-between cursor-pointer select-none"
            onClick={() => setIsDeveloperToolsExpanded(!isDeveloperToolsExpanded)}
          >
            <h2 className="text-xl font-semibold text-red-600 dark:text-red-400 theme-transition">Developer Tools</h2>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {isDeveloperToolsExpanded ? 'Click to collapse' : 'Click to expand'}
              </span>
              <svg 
                className={`w-5 h-5 text-red-600 dark:text-red-400 transition-transform duration-200 ${isDeveloperToolsExpanded ? 'rotate-90' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
          
          {isDeveloperToolsExpanded && (
            <div className="space-y-2 mt-6">
              <Button className="bg-red-600 hover:bg-red-700 text-white w-full" data-testid="mock-button" data-variant="secondary" onClick={handleResetSubscription}>Reset My Subscription Data</Button>
              <Button onClick={handleBackdateLesson1Click} variant="secondary" disabled={isBackdatingLesson1} className="bg-purple-600 hover:bg-purple-700 text-white w-full mb-2">Backdate Lesson 1 Completions</Button>
              <Button onClick={handleBackdateLesson2Click} variant="secondary" disabled={isBackdatingLesson2} className="bg-purple-600 hover:bg-purple-700 text-white w-full">Backdate Lesson 2 Completions</Button>
              <Button onClick={handleBackdateLesson3Click} variant="secondary" disabled={isBackdatingLesson3} className="bg-purple-600 hover:bg-purple-700 text-white w-full mt-2">Backdate Lesson 3 Completion</Button>
              <Button onClick={handleResetLesson1} variant="secondary" disabled={isResetting} className="bg-yellow-600 hover:bg-yellow-700 text-white w-full mb-2">Reset Lesson 1 Completions</Button>
              <Button onClick={handleResetLesson2} variant="secondary" disabled={isResetting} className="bg-yellow-600 hover:bg-yellow-700 text-white w-full">Reset Lesson 2 Completions</Button>
              <Button onClick={handleResetLesson3} variant="secondary" disabled={isResettingLesson3} className="bg-yellow-600 hover:bg-yellow-700 text-white w-full mt-2">Reset Lesson 3 Completions</Button>
              <Button onClick={handleResetLesson4} variant="secondary" disabled={isResetting} className="bg-yellow-600 hover:bg-yellow-700 text-white w-full mt-2">Reset Lesson 4 Completions</Button>
              <Button onClick={handleForceLesson4Completion} disabled={processing} className="bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/30 theme-transition w-full">{processing ? <LoadingSpinner size="sm" /> : 'Force Lesson 4 Completion'}</Button>
              <Button onClick={handleResetLesson5} variant="secondary" disabled={isResetting} className="bg-yellow-600 hover:bg-yellow-700 text-white w-full mt-2">Reset Lesson 5 Completions</Button>
              <Button onClick={handleResetEntries} variant="secondary" disabled={isResettingEntries} className="bg-red-600 hover:bg-red-700 text-white w-full mt-4">Reset All Entries (For Lesson 4 Testing)</Button>
              <Button onClick={async () => {
                if (!confirm('Are you sure you want to update lesson 1 timer settings?')) return;
                try {
                  setLoading(true);
                  const token = await user.getIdToken();
                  const response = await fetch('/api/admin/set-lesson-timer', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`
                    }
                  });
                  if (!response.ok) throw new Error('Failed to update lesson 1 timer settings');
                  toast.success('Successfully updated lesson 1 timer settings');
                  router.refresh();
                } catch (error) {
                  console.error('Error updating lesson 1 timer settings:', error);
                  toast.error('Failed to update lesson 1 timer settings');
                } finally {
                  setLoading(false);
                }
              }} className="bg-purple-600 hover:bg-purple-700 text-white">Update Lesson 1 Timer Settings</Button>
            </div>
          )}
        </Card>
        
        <Card className="p-6 mb-8">
          <div 
            className="flex items-center justify-between cursor-pointer select-none"
            onClick={() => setIsAdminInfoExpanded(!isAdminInfoExpanded)}
          >
            <h2 className="text-xl font-semibold">Admin Information</h2>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {isAdminInfoExpanded ? 'Click to collapse' : 'Click to expand'}
              </span>
              <svg 
                className={`w-5 h-5 text-gray-600 dark:text-gray-400 transition-transform duration-200 ${isAdminInfoExpanded ? 'rotate-90' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
          
          {isAdminInfoExpanded && (
            <div className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-600 mb-1">Email:</p>
                  <p className="font-medium">{user.email}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">User ID:</p>
                  <p className="font-medium">{user.uid}</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={async () => {
                  if (user) {
                    const token = await user.getIdToken();
                    console.log('Firebase ID Token:', token);
                    if (navigator.clipboard) {
                      await navigator.clipboard.writeText(token);
                      alert('ID token copied to clipboard!');
                    } else {
                      alert('Token: ' + token);
                    }
                  }
                }}
              >
                Log & Copy Firebase ID Token
              </Button>
            </div>
          )}
        </Card>

      </div>
    </Layout>
  );
} 