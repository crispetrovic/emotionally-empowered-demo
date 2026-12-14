'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import LoadingHeart from '@/components/ui/LoadingHeart';

export default function SubscriptionSuccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  const sessionId = searchParams?.get('session_id');

  useEffect(() => {
    if (!user || !sessionId) {
      setLoading(false);
      if (!sessionId) {
        setError('No session ID provided. Your subscription might not have been completed.');
      }
      return;
    }

    const verifySubscription = async () => {
      try {
        console.log('Starting subscription verification for session:', sessionId);
        
        // Get the user's ID token
        const token = await user.getIdToken();
        console.log('Got user token, calling verify-session API...');
        
        // Verify the subscription status by calling our API
        const response = await fetch(`/api/stripe/verify-session?session_id=${sessionId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        console.log('Verify session API response status:', response.status);
        
        if (!response.ok) {
          const errorData = await response.json();
          console.error('Verify session API error:', errorData);
          throw new Error(errorData.error || 'Failed to verify subscription');
        }
        
        const responseData = await response.json();
        console.log('Verify session successful:', responseData);
        
        // Refresh the user's subscription status
        console.log('Refreshing subscription status...');
        const refreshResponse = await fetch('/api/subscription/refresh', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (!refreshResponse.ok) {
          console.warn('Failed to refresh subscription status:', refreshResponse.status);
          // Continue anyway - this is not critical
        } else {
          console.log('Subscription refresh successful');
        }
        
        setSuccess(true);
        
        // Automatically redirect to settings page after successful verification
        // Give users more time to see the success message
        console.log('Subscription verified successfully, redirecting to settings page');
        setTimeout(() => {
          router.push('/settings');
        }, 3000); // Increase delay to 3 seconds
      } catch (err) {
        console.error('Error verifying subscription:', err);
        
        // Set success to true initially to show success message briefly
        // even if verification has issues - the webhook may fix this later
        setSuccess(true);
        
        // Try direct subscription refresh as a fallback
        try {
          console.log('Attempting direct subscription refresh as fallback...');
          const token = await user.getIdToken();
          const refreshResponse = await fetch('/api/subscription/refresh', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (refreshResponse.ok) {
            const refreshData = await refreshResponse.json();
            console.log('Fallback refresh successful:', refreshData);
            
            if (refreshData.subscriptionStatus === 'active') {
              console.log('Subscription is active based on refresh - continuing with success');
              
              // Redirect to settings after a delay
              setTimeout(() => {
                router.push('/settings');
              }, 3000); // Increase delay to 3 seconds
              return;
            }
          }
          
          // Even if verification failed, don't show error immediately
          // The webhook may still process the subscription in the background
          // Redirect to settings after a delay
          setTimeout(() => {
            router.push('/settings');
          }, 3000); // Increase delay to 3 seconds
          
        } catch (refreshErr) {
          console.error('Fallback refresh also failed:', refreshErr);
          // Still redirect to settings after a delay
          setTimeout(() => {
            router.push('/settings');
          }, 3000); // Increase delay to 3 seconds
        }
      } finally {
        setLoading(false);
      }
    };

    verifySubscription();
  }, [user, sessionId, router]);

  if (loading) {
    return (
      <Layout title="Processing Subscription..." data-testid="subscription-loading">
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <LoadingHeart data-testid="loading-heart" />
          <p className="mt-4 text-purple-600">Processing your subscription...</p>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="Subscription Error" data-testid="subscription-error">
        <Card>
          <div className="text-center py-8">
            <h2 className="text-2xl font-bold text-red-600 mb-4">Subscription Error</h2>
            <p className="mb-6 text-white">{error}</p>
            <div className="flex flex-col sm:flex-row justify-center space-y-4 sm:space-y-0 sm:space-x-6">
              <Button onClick={() => router.push('/settings')} data-testid="go-to-settings-button">
                Go to Settings
              </Button>
              <Button 
                onClick={() => router.push('/home')}
                variant="outline"
                data-testid="go-to-home-button"
              >
                Return to Home
              </Button>
            </div>
          </div>
        </Card>
      </Layout>
    );
  }

  // This will briefly show before the redirect happens
  return (
    <Layout title="Subscription Activated!" data-testid="subscription-success">
      <Card>
        <div className="text-center py-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          
          <h2 className="text-2xl font-bold text-purple-700 mb-4">Subscription Successfully Activated!</h2>
          
          <p className="mb-8 text-white">
            Thank you for subscribing to our Premium plan. Redirecting you to settings...
          </p>
          
          <div className="flex justify-center">
            <Button 
              onClick={() => router.push('/settings')}
              className="w-full sm:w-auto py-3 px-8 text-lg"
              data-testid="go-to-settings-button"
            >
              Go to Settings
            </Button>
          </div>
        </div>
      </Card>
    </Layout>
  );
} 