'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import SignInPrompt from '@/components/auth/SignInPrompt';
import LoadingHeart from '@/components/ui/LoadingHeart';
import { dedupedFetch } from '@/utils/dedupedFetch';

export default function SubscriptionPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCurrentlySubscribed, setIsCurrentlySubscribed] = useState(false);
  
  // Check current subscription status when page loads
  useEffect(() => {
    const checkSubscriptionStatus = async () => {
      if (!user) return;
      
      try {
        // [2025-05-17] Updated to use dedupedFetch for better performance
        const token = await user.getIdToken();
        
        // Here we explicitly want subscription validation since this is the subscription page
        const data = await dedupedFetch('/api/user/data?validateSubscription=true', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        setIsCurrentlySubscribed(data.userData?.subscriptionStatus === 'active');
      } catch (err) {
        console.error('Error checking subscription status:', err);
      }
    };
    
    checkSubscriptionStatus();
  }, [user]);

  const handleSubscribe = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await user.getIdToken()}`
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }
      
      const { url } = await response.json();
      window.location.href = url;
    } catch (err) {
      console.error('Error starting checkout:', err);
      setError('Failed to start checkout process. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <Layout title="Loading...">
        <LoadingHeart />
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout title="Premium Subscription">
        <SignInPrompt message="Please sign in to subscribe to our premium plan." />
      </Layout>
    );
  }
  
  if (isCurrentlySubscribed) {
    return (
      <Layout title="Already Subscribed" showBack={true}>
        <div className="max-w-2xl mx-auto">
          <Card className="mb-6">
            <div className="text-center p-8">
              <h2 className="text-2xl font-bold text-purple-700 mb-2">You're already a Premium Member!</h2>
              <p className="text-gray-600 mb-8">
                You already have access to all premium features and unlimited entries.
              </p>
              
              <Button
                onClick={() => router.push('/home')}
                className="w-full bg-purple-700 hover:bg-purple-800 py-3 rounded-xl"
              >
                Go to Dashboard
              </Button>
            </div>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Premium Subscription" showBack={true}>
      <div className="max-w-2xl mx-auto">
        <Card className="mb-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-purple-700 dark:text-purple-300 mb-2">Upgrade to Premium</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-8">
              Unlock unlimited entries and all premium features
            </p>
            
            <div className="bg-purple-50 dark:bg-purple-900/30 rounded-lg p-8 mb-8">
              {/* [2024-06-09] Moved and resized price: Now just above Subscribe Now button, reduced size for less visual dominance. */}
              <ul className="text-left space-y-3 mb-8 text-gray-700 dark:text-gray-300">
                <li className="flex items-start">
                  <svg className="h-6 w-6 text-green-500 dark:text-green-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                  <span>Unlimited entries</span>
                </li>
                <li className="flex items-start">
                  <svg className="h-6 w-6 text-green-500 dark:text-green-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                  <span>Access to all features</span>
                </li>
                <li className="flex items-start">
                  <svg className="h-6 w-6 text-green-500 dark:text-green-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                  <span>Investment in yourself - you deserve it!</span>
                </li>
              </ul>
              {/* Price moved here and resized */}
              <div className="flex justify-center items-baseline mb-4">
                <span className="text-2xl font-extrabold text-purple-700 dark:text-purple-300">$12.99</span>
                <span className="text-base text-purple-600 dark:text-purple-400 ml-1">/month</span>
              </div>
              {error && (
                <div className="text-red-500 mb-4">
                  {error}
                </div>
              )}
              <Button
                onClick={handleSubscribe}
                loading={loading}
                className="w-full bg-purple-700 hover:bg-purple-800 py-3 rounded-xl"
              >
                Subscribe Now
              </Button>
            </div>
            
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Secure payment processing by Stripe. Cancel anytime.
            </p>
          </div>
        </Card>
        
        <div className="text-center">
          <Button 
            onClick={() => router.back()} 
            variant="outline"
          >
            Go Back
          </Button>
        </div>
      </div>
    </Layout>
  );
} 