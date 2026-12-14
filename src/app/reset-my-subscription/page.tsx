'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export default function ResetMySubscriptionPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const resetSubscription = async () => {
    if (!user) {
      setError('You must be logged in to reset your subscription');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('Resetting your subscription...');
      
      const token = await user.getIdToken();
      const response = await fetch('/api/user/reset-my-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to reset subscription');
      }
      
      setMessage('Your subscription has been reset successfully!');
    } catch (err: any) {
      console.error('Error resetting subscription:', err);
      setError(err.message || 'An error occurred while resetting your subscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Reset My Subscription" showBack={true}>
      <Card className="mb-6">
        <h2 className="text-xl font-semibold text-purple-700 mb-6">
          Reset My Subscription
        </h2>
        
        <div className="space-y-6">
          <p className="text-gray-700">
            Use this page to reset your subscription data for testing purposes.
            This will cancel your subscription in Stripe and reset your subscription status in Firebase.
          </p>
          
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
          
          <div className="flex space-x-4">
            <Button
              onClick={resetSubscription}
              loading={loading}
              className="bg-yellow-600 hover:bg-yellow-700"
            >
              Reset My Subscription
            </Button>
            
            <Button
              onClick={() => router.push('/settings')}
              variant="secondary"
            >
              Go to Settings
            </Button>
          </div>
        </div>
      </Card>
    </Layout>
  );
} 