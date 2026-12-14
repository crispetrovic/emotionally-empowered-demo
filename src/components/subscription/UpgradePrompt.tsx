import React, { useState, useEffect } from 'react';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

interface UpgradePromptProps {
  onClose?: () => void;
}

export default function UpgradePrompt({ onClose }: UpgradePromptProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    console.log('UpgradePrompt mounted');
    return () => {
      console.log('UpgradePrompt unmounted');
    };
  }, []);

  const handleUpgrade = async () => {
    console.log('handleUpgrade called');
    if (!user) {
      setError('You must be logged in to upgrade.');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      
      // Call the Stripe checkout API
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await user.getIdToken()}`
        },
      });
      
      const responseData = await response.json();
      
      if (!response.ok) {
        const errorMessage = responseData.error || 'Failed to create checkout session';
        console.error('Checkout error:', { status: response.status, message: errorMessage });
        throw new Error(errorMessage);
      }
      
      // Redirect to the Stripe checkout page
      window.location.href = responseData.url;
    } catch (err) {
      console.error('Error starting checkout:', err);
      setError('Failed to start checkout process. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleMaybeLater = (e: React.MouseEvent) => {
    // Prevent any default behavior
    e.preventDefault();
    
    // First close the modal if onClose is provided
    if (onClose) {
      onClose();
    }
    
    // Use timeout to ensure the onClose has time to complete
    setTimeout(() => {
      // Force navigation to home page using absolute URL
      const baseUrl = window.location.origin;
      const homePath = '/home';
      
      console.log('UpgradePrompt: Forcefully redirecting to home page');
      // Use replace instead of href to prevent back button from returning to this page
      window.location.replace(baseUrl + homePath);
    }, 50);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 sm:p-4 backdrop-blur-sm overflow-y-auto">
      <div className="max-w-md w-full mx-auto my-1 sm:my-4">
        <Card className="max-h-[90vh] overflow-y-auto">
          <div className="text-center space-y-2 sm:space-y-4 p-3 sm:p-6">
            <h2 className="text-xl sm:text-2xl font-bold">Upgrade to Premium</h2>
            
            <div className="py-1 sm:py-4">
              <p className="text-base sm:text-lg mb-1 sm:mb-2">
                You've reached the limit of 5 entries on the free plan.
              </p>
              <p className="text-sm sm:text-md">
                Unlock unlimited entries and premium features by upgrading today.
              </p>
            </div>
            
            <div className="bg-purple-50 dark:bg-purple-900/30 rounded-lg p-4 sm:p-6 my-2 sm:my-4">
              <h3 className="text-lg sm:text-xl font-semibold text-purple-700 dark:text-purple-300 mb-1">Premium Subscription</h3>
              {/* [2024-06-09] Reduced price text size by 70% for less visual dominance. */}
              <p className="text-base sm:text-lg font-bold mb-1 sm:mb-2 py-1 px-2 bg-white dark:bg-gray-800 text-black dark:text-white rounded inline-block mx-auto">$12.99/month</p>
              <ul className="text-left text-gray-700 dark:text-gray-300 space-y-1 sm:space-y-2 mb-3 sm:mb-4">
                <li className="flex items-start">
                  <svg className="h-5 w-5 text-green-500 dark:text-green-400 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                  <span>Unlimited journal entries</span>
                </li>
                <li className="flex items-start">
                  <svg className="h-5 w-5 text-green-500 dark:text-green-400 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                  <span>Access to all features</span>
                </li>
                <li className="flex items-start">
                  <svg className="h-5 w-5 text-green-500 dark:text-green-400 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                  <span>Invest in yourself - you're worth it!</span>
                </li>
              </ul>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1 sm:mb-2">Cancel anytime. No long-term commitment.</p>
            </div>

            {error && (
              <div className="text-red-500 mb-3">
                {error}
              </div>
            )}
            
            <div className="flex flex-col sm:flex-row space-y-1 sm:space-y-0 sm:space-x-4 justify-center">
              <Button 
                onClick={handleUpgrade}
                loading={loading}
                className="bg-purple-600 hover:bg-purple-700 transition-colors py-1.5 sm:py-2"
              >
                Upgrade Now
              </Button>
              
              {/* Plain HTML button with direct navigation */}
              <button 
                type="button"
                onClick={() => {
                  if (onClose) onClose();
                  console.log('Direct navigation to home');
                  window.location.href = window.location.origin + '/home';
                }}
                className="px-4 py-1.5 sm:py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors rounded font-medium"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
} 