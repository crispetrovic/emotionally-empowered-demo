'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export default function ResetSubscriptionPage() {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [subscriptionId, setSubscriptionId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [userData, setUserData] = useState<any>(null);

  // Check if the current user is an admin
  useEffect(() => {
    if (user && !isAdmin) {
      console.log('Not an admin, redirecting to home');
      // Redirect non-admin users
      router.push('/home');
    } else if (user === null) {
      console.log('No user, redirecting to signin');
      // User is not logged in
      router.push('/signin');
    }
  }, [user, isAdmin, router]);

  // Find user by email
  const findUserByEmail = async () => {
    if (!email.trim()) {
      setError('Please enter an email address.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('Searching for user...');
      
      const token = await user!.getIdToken();
      const response = await fetch(`/api/admin/find-user-by-email?email=${encodeURIComponent(email)}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to find user');
      }
      
      const data = await response.json();
      if (data.user) {
        setUserId(data.user.uid);
        setUserData(data.user);
        setSubscriptionId(data.user.subscriptionId || '');
        setCustomerId(data.user.customerId || '');
        setMessage(`Found user: ${data.user.displayName || data.user.email}`);
      } else {
        setError('User not found');
        setUserId('');
        setUserData(null);
      }
    } catch (err) {
      console.error('Error finding user:', err);
      setError('Error finding user');
    } finally {
      setLoading(false);
    }
  };

  // Reset subscription in Firebase
  const resetFirebaseSubscription = async () => {
    if (!userId) {
      setError('Please find a user first');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('Resetting subscription in Firebase...');
      
      const token = await user!.getIdToken();
      const response = await fetch('/api/admin/reset-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userId })
      });
      
      if (!response.ok) {
        throw new Error('Failed to reset subscription in Firebase');
      }
      
      setMessage('Successfully reset subscription in Firebase');
      
      // Refresh user data
      findUserByEmail();
    } catch (err) {
      console.error('Error resetting subscription:', err);
      setError('Error resetting subscription in Firebase');
    } finally {
      setLoading(false);
    }
  };

  // Cancel subscription in Stripe
  const cancelStripeSubscription = async () => {
    if (!subscriptionId) {
      setError('No subscription ID found');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('Cancelling subscription in Stripe...');
      
      const token = await user!.getIdToken();
      const response = await fetch('/api/admin/cancel-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ subscriptionId })
      });
      
      if (!response.ok) {
        throw new Error('Failed to cancel subscription in Stripe');
      }
      
      setMessage('Successfully cancelled subscription in Stripe');
      
      // Refresh user data
      findUserByEmail();
    } catch (err) {
      console.error('Error cancelling subscription:', err);
      setError('Error cancelling subscription in Stripe');
    } finally {
      setLoading(false);
    }
  };

  // Delete customer in Stripe
  const deleteStripeCustomer = async () => {
    if (!customerId) {
      setError('No customer ID found');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('Deleting customer in Stripe...');
      
      const token = await user!.getIdToken();
      const response = await fetch('/api/admin/delete-customer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ customerId })
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete customer in Stripe');
      }
      
      setMessage('Successfully deleted customer in Stripe');
      
      // Refresh user data
      findUserByEmail();
    } catch (err) {
      console.error('Error deleting customer:', err);
      setError('Error deleting customer in Stripe');
    } finally {
      setLoading(false);
    }
  };

  // Only render if user is admin
  if (!isAdmin) {
    return (
      <Layout title="Unauthorized">
        <Card>
          <div className="text-center py-8">
            <h2 className="text-xl font-semibold text-red-600 mb-4">Access Denied</h2>
            <p className="text-gray-700 mb-4">You do not have permission to access this page.</p>
            <Button onClick={() => router.push('/home')}>
              Return to Home
            </Button>
          </div>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout title="Reset Subscription" showBack={true}>
      <Card className="mb-6">
        <h2 className="text-xl font-semibold text-purple-700 mb-6">
          Admin: Reset Subscription
        </h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Find User by Email
            </label>
            <div className="flex space-x-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <Button 
                onClick={findUserByEmail}
                loading={loading && message === 'Searching for user...'}
                className="whitespace-nowrap"
              >
                Find User
              </Button>
            </div>
          </div>

          {userData && (
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <h3 className="text-lg font-medium text-gray-800 mb-3">User Information</h3>
              <div className="grid grid-cols-1 gap-2 text-sm">
                <div><span className="font-semibold">ID:</span> {userId}</div>
                <div><span className="font-semibold">Email:</span> {userData.email}</div>
                <div><span className="font-semibold">Name:</span> {userData.displayName || 'N/A'}</div>
                <div><span className="font-semibold">Subscription Status:</span> {userData.subscriptionStatus || 'None'}</div>
                <div><span className="font-semibold">Subscription ID:</span> {subscriptionId || 'None'}</div>
                <div><span className="font-semibold">Customer ID:</span> {customerId || 'None'}</div>
                {userData.subscriptionPeriodEnd && (
                  <div>
                    <span className="font-semibold">Period End:</span> {new Date(userData.subscriptionPeriodEnd).toLocaleString()}
                  </div>
                )}
              </div>
            </div>
          )}

          {message && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
              {message}
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {userData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div>
                <Button
                  onClick={resetFirebaseSubscription}
                  loading={loading && message === 'Resetting subscription in Firebase...'}
                  className="w-full bg-yellow-600 hover:bg-yellow-700"
                  disabled={!userId}
                >
                  Reset Firebase Subscription
                </Button>
              </div>
              
              <div>
                <Button
                  onClick={cancelStripeSubscription}
                  loading={loading && message === 'Cancelling subscription in Stripe...'}
                  className="w-full bg-red-600 hover:bg-red-700"
                  disabled={!subscriptionId}
                >
                  Cancel Stripe Subscription
                </Button>
              </div>
              
              <div>
                <Button
                  onClick={deleteStripeCustomer}
                  loading={loading && message === 'Deleting customer in Stripe...'}
                  className="w-full bg-red-600 hover:bg-red-700"
                  disabled={!customerId}
                >
                  Delete Stripe Customer
                </Button>
              </div>
              
              <div>
                <Button
                  onClick={() => router.push(`/settings`)}
                  className="w-full"
                >
                  Go to Settings
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </Layout>
  );
} 