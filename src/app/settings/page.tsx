'use client';

import { useState, useEffect } from 'react';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import AddTestEntries from '@/components/home/AddTestEntries';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import StripeReturnHandler from '@/components/subscription/StripeReturnHandler';
import AuthDebugButton from '@/components/auth/AuthDebugButton';
import { db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import SimpleNotificationToggle from '@/components/notifications/SimpleNotificationToggle';

// Helper function to safely parse date strings and timestamps
const safeParseDate = (dateValue: any): string | null => {
  if (!dateValue) return null;
  
  try {
    // If it's already an ISO string that parses correctly, just return it
    if (typeof dateValue === 'string') {
      const date = new Date(dateValue);
      if (!isNaN(date.getTime())) {
        return dateValue;
      }
    }
    
    // Try to convert from a timestamp (seconds or milliseconds)
    if (typeof dateValue === 'number' || (typeof dateValue === 'string' && !isNaN(Number(dateValue)))) {
      const timestamp = Number(dateValue);
      // If timestamp is in seconds (Unix timestamp), convert to milliseconds
      const milliseconds = timestamp < 1000000000000 ? timestamp * 1000 : timestamp;
      const date = new Date(milliseconds);
      if (!isNaN(date.getTime())) {
        return date.toISOString();
      }
    }
    
    console.warn('Could not parse date value:', dateValue);
    return null;
  } catch (e) {
    console.error('Error parsing date:', e, 'Original value:', dateValue);
    return null;
  }
};

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout, isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [timezone, setTimezone] = useState('');
  const [userData, setUserData] = useState<any>(null);
  const [loadingUserData, setLoadingUserData] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  const [isBackdatingLesson1, setIsBackdatingLesson1] = useState(false);
  const [isBackdatingLesson2, setIsBackdatingLesson2] = useState(false);
  const [isResettingLesson3, setIsResettingLesson3] = useState(false);
  const [isBackdatingLesson3, setIsBackdatingLesson3] = useState(false);
  const [isResettingEntries, setIsResettingEntries] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    console.log('[SETTINGS] Component mounted, checking auth state');
    
    // Get timezone from localStorage or system
    const userTimezone = localStorage.getItem('userTimezone') || 
      Intl.DateTimeFormat().resolvedOptions().timeZone;
    setTimezone(userTimezone);

    // Simple auth check - no navigation prevention
    if (!user && !loading) {
      console.log('[SETTINGS] No user detected after loading completed');
    }
    
    console.log('[SETTINGS] Auth state on mount:', { 
      userAuthenticated: !!user, 
      loading, 
      path: window.location.pathname 
    });
  }, [user, loading]);
  
  // Remove the useEffect that prevented page unload/refresh

  // Add a separate effect for user data fetching to avoid dependencies issues
  useEffect(() => {
    // Only fetch user data if we have a user
    if (user) {
      fetchUserData();
    }
  }, [user]);

  const handleLogout = async () => {
    setProcessing(true);
    try {
      await logout();
      // Let the auth context handle navigation
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to log out');
      setProcessing(false);
    }
  };

  const handleTimezoneChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newTimezone = e.target.value;
    setTimezone(newTimezone);
    localStorage.setItem('userTimezone', newTimezone);
    // Update the user's timezone in Firestore
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid), { timezone: newTimezone });
      } catch (err) {
        console.error('Failed to update timezone in Firestore:', err);
      }
    }
  };

  const handleResetSubscription = async () => {
    if (!confirm('Are you sure you want to reset your subscription? This will cancel any active subscription in Stripe.')) {
      return;
    }
    try {
      setLoading(true);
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
      setLoading(false);
    }
  };

  // Create a dedicated, robust function for subscription refreshes
  const refreshSubscriptionData = async () => {
    console.log('[SETTINGS] Refreshing subscription data');
    try {
      // Only proceed if user is available
      if (!user) {
        console.log('[SETTINGS] Cannot refresh subscription - no user available');
        return;
      }

      // Get the token, with retry if needed
      let token;
      try {
        token = await user.getIdToken();
      } catch (error) {
        console.error('[SETTINGS] Error getting user token for subscription refresh:', error);
        // If we can't get a token, we can't continue
        return;
      }

      console.log('[SETTINGS] Calling subscription refresh API');
      const refreshResponse = await fetch('/api/subscription/refresh', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json();
        console.log('[SETTINGS] Subscription refreshed successfully:', refreshData);
        
        // After successful subscription refresh, also fetch updated user data
        fetchUserData();
      } else {
        const errorData = await refreshResponse.json().catch(() => null) || await refreshResponse.text();
        console.error('[SETTINGS] Failed to refresh subscription data:', errorData);
      }
    } catch (error) {
      console.error('[SETTINGS] Error in refreshSubscriptionData:', error);
    }
  };

  const fetchUserData = async () => {
    if (!user) return;
    
    try {
      setLoadingUserData(true);
      const token = await user.getIdToken();
      
      // Fetch the latest user data
      try {
        const response = await fetch('/api/user/data', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          console.log('User data retrieved:', data.userData);
          
          // Log all subscription-related data for debugging
          console.log('Subscription data:', {
            status: data.userData?.subscriptionStatus,
            id: data.userData?.subscriptionId,
            periodEnd: data.userData?.subscriptionPeriodEnd,
            cancelAtPeriodEnd: data.userData?.cancelAtPeriodEnd,
            canceledAt: data.userData?.subscriptionCanceledAt
          });
          
          // Ensure subscription period end is in a valid format
          if (data.userData?.subscriptionPeriodEnd) {
            const safeDate = safeParseDate(data.userData.subscriptionPeriodEnd);
            if (safeDate) {
              data.userData.subscriptionPeriodEnd = safeDate;
            } else {
              // If we couldn't parse the date, use the current date plus 30 days as fallback
              console.warn('Using fallback date for unparseable subscription end date');
              const fallbackDate = new Date();
              fallbackDate.setDate(fallbackDate.getDate() + 30);
              data.userData.subscriptionPeriodEnd = fallbackDate.toISOString();
            }
          } else {
            console.warn('No subscriptionPeriodEnd in user data');
          }
          
          setUserData(data.userData);
        } else {
          console.error('Failed to fetch user data:', await response.text());
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    } catch (error) {
      console.error('Error in fetchUserData:', error);
    } finally {
      setLoadingUserData(false);
    }
  };

  // Replace the safeRefresh method with a simpler one
  const safeRefresh = () => {
    // Simply use router.refresh() since we've fixed the redirection issues
    router.refresh();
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
        safeRefresh(); // Use safe refresh instead of window.location.reload()
      } else {
        toast.error('Failed to reset Lesson 1 completions');
      }
    } catch (error) {
      console.error('Error resetting completions:', error);
      toast.error('Failed to reset Lesson 1 completions');
    }
    setIsResetting(false);
  };

  // Add all other handler functions back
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
        safeRefresh(); // Use safe refresh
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
        safeRefresh(); // Use safe refresh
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
        safeRefresh(); // Use safe refresh
      } else {
        toast.error('Failed to reset Lesson 4 completions');
      }
    } catch (error) {
      console.error('Error resetting Lesson 4 completions:', error);
      toast.error('Failed to reset Lesson 4 completions');
    }
    setIsResetting(false);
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
          safeRefresh(); // Use safe refresh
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

    console.log('Starting backdate for lesson 2');
    
    if (window.confirm('This will add 6 backdated completions for Lesson 2. Continue?')) {
      try {
        setIsBackdatingLesson2(true);
        
        // Get token and log it (partially redacted for security)
        const token = await user.getIdToken();
        const tokenPreview = token.substring(0, 10) + '...' + token.substring(token.length - 5);
        console.log('Token for backdate request:', tokenPreview);
        
        console.log('Sending backdate request for lesson 2...');
        const response = await fetch('/api/admin/backdate-challenges', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ lessonId: 2 })
        });

        console.log('Backdate response status:', response.status);
        const responseData = await response.json();
        console.log('Backdate response data:', responseData);
        
        if (response.ok) {
          toast.success('Successfully added 6 backdated completions for Lesson 2');
          console.log('Backdate successful, using safe refresh...');
          safeRefresh(); // Use safe refresh
        } else {
          console.error('Backdate failed with status:', response.status);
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

    console.log('Starting backdate for lesson 3');
    
    if (window.confirm('This will add a completion for Lesson 3. Continue?')) {
      try {
        setIsBackdatingLesson3(true);
        
        // Get token and log it (partially redacted for security)
        const token = await user.getIdToken();
        const tokenPreview = token.substring(0, 10) + '...' + token.substring(token.length - 5);
        console.log('Token for backdate request:', tokenPreview);
        
        console.log('Sending backdate request for lesson 3...');
        const response = await fetch('/api/admin/backdate-challenges', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ lessonId: 3 })
        });

        console.log('Backdate response status:', response.status);
        const responseData = await response.json();
        console.log('Backdate response data:', responseData);
        
        if (response.ok) {
          toast.success('Successfully added a completion for Lesson 3');
          console.log('Backdate successful, using safe refresh...');
          safeRefresh(); // Use safe refresh
        } else {
          console.error('Backdate failed with status:', response.status);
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
        safeRefresh(); // Use safe refresh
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
        safeRefresh(); // Use safe refresh
      } else {
        toast.error('Failed to reset Lesson 5 completions');
      }
    } catch (error) {
      console.error('Error resetting completions:', error);
      toast.error('Failed to reset Lesson 5 completions');
    }
    setIsResetting(false);
  };

  return (
    <Layout title="Settings" showBack={true}>
      <StripeReturnHandler onReturnFromStripe={refreshSubscriptionData} />
      
      <div className="space-y-6">
        <Card>
          <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 mb-6 theme-transition">
            Account Settings
          </h2>
          
          {/* Logout Section */}
          <div className="mb-6">
            <h3 className="text-lg font-medium mb-2 text-gray-900 dark:text-white theme-transition">Sign Out</h3>
            <Button 
              onClick={handleLogout}
              disabled={processing}
              variant="secondary"
            >
              {processing ? 'Signing out...' : 'Sign Out'}
            </Button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 theme-transition">
                Email
              </label>
              <p className="text-gray-900 dark:text-gray-100 theme-transition">{user?.email}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 theme-transition">
                Name
              </label>
              <p className="text-gray-900 dark:text-gray-100 theme-transition">{user?.displayName || 'Not set'}</p>
            </div>

            <div>
              <label htmlFor="timezone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 theme-transition">
                Timezone
              </label>
              <select
                id="timezone"
                value={timezone}
                onChange={handleTimezoneChange}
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
          </div>
        </Card>

        {/* Notification Settings */}
        <Card>
          <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 mb-6 theme-transition">
            Daily Reminder Notifications
          </h2>
          <SimpleNotificationToggle 
            showAsCard={false}
            onSuccess={() => {
              toast.success('Notification preferences updated successfully!');
            }}
            onError={(error) => {
              toast.error(`Failed to update notifications: ${error}`);
            }}
          />
        </Card>

        {isAdmin && (
          <Card>
            <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 mb-6 theme-transition">
              Admin Tools
            </h2>
            {/* [2024-06-09] Only the Go to Admin Dashboard button remains here. All other admin and developer tools have been moved to /admin. See project discussion. */}
            <div className="mb-6 flex justify-center">
              <Button
                onClick={() => router.push('/admin')}
                className="bg-purple-600 hover:bg-purple-700 text-white mb-2"
              >
                Go to Admin Dashboard
              </Button>
            </div>
          </Card>
        )}

        <Card>
          <h2 className="text-xl font-semibold text-purple-700 dark:text-purple-400 mb-6 theme-transition">
            Subscription
          </h2>
          
          {loadingUserData ? (
            <p className="text-gray-500 dark:text-gray-400 theme-transition">Loading subscription info...</p>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 theme-transition">
                  Plan
                </label>
                <p className="text-gray-900 dark:text-gray-100 flex items-center theme-transition">
                  {userData?.subscriptionStatus === 'active' ? (
                    userData?.cancelAtPeriodEnd ? (
                      <>
                        <span className="inline-block w-2 h-2 rounded-full bg-orange-500 mr-2"></span>
                        Empowered (Canceling)
                      </>
                    ) : (
                      <>
                        <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                        Empowered
                      </>
                    )
                  ) : userData?.subscriptionStatus === 'canceled' ? (
                    <>
                      <span className="inline-block w-2 h-2 rounded-full bg-red-500 mr-2"></span>
                      Empowered (Canceled)
                    </>
                  ) : (
                    <>
                      <span className="inline-block w-2 h-2 rounded-full bg-gray-400 mr-2"></span>
                      Free
                    </>
                  )}
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 theme-transition">
                  Entries
                </label>
                <p className="text-gray-900 dark:text-gray-100 theme-transition">
                  {userData?.entryCount || 0} entries 
                  {userData?.subscriptionStatus !== 'active' && userData?.subscriptionStatus !== 'canceled' && (
                    <span className="text-gray-500 dark:text-gray-400 ml-1 theme-transition">
                      ({Math.max(0, 5 - (userData?.entryCount || 0))} remaining)
                    </span>
                  )}
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 theme-transition">
                  Renewal Date
                </label>
                <p className="text-gray-900 dark:text-gray-100 theme-transition">
                  {userData?.subscriptionStatus === 'active' ? (
                    userData?.cancelAtPeriodEnd ? (
                      <>
                        <span className="text-orange-500">
                          Canceled - Access until {userData?.subscriptionPeriodEnd ? (
                            new Date(userData.subscriptionPeriodEnd).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })
                          ) : (
                            "Unknown date"
                          )}
                        </span>
                      </>
                    ) : (
                      userData?.subscriptionPeriodEnd ? (
                        new Date(userData.subscriptionPeriodEnd).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      ) : (
                        "Unknown date"
                      )
                    )
                  ) : (
                    "Not applicable"
                  )}
                </p>
              </div>
              
              {/* Subscription Management Button */}
              <div className="mt-4">
                {userData?.subscriptionStatus === 'active' ? (
                  <Button 
                    onClick={async () => {
                      try {
                        setProcessing(true);
                        const token = await user?.getIdToken();
                        const response = await fetch('/api/stripe/customer-portal', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                          }
                        });
                        
                        const data = await response.json();
                        
                        if (response.ok && data.url) {
                          window.location.href = data.url;
                        } else {
                          console.error('Failed to open customer portal:', data.error);
                          alert('Could not open subscription management. Please try again later.');
                        }
                      } catch (error) {
                        console.error('Error opening customer portal:', error);
                        alert('An error occurred. Please try again later.');
                      } finally {
                        setProcessing(false);
                      }
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                    disabled={processing}
                  >
                    {processing ? 'Loading...' : 'Manage Subscription'}
                  </Button>
                ) : (
                  <Button 
                    onClick={() => router.push('/subscription')}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Upgrade to Empowered
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
}