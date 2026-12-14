'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/layout/Layout';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

export default function AdminAuthCheck() {
  const { user, isAdmin, loading, getAuthToken } = useAuth();
  const [tokenInfo, setTokenInfo] = useState<any>(null);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiResponse, setApiResponse] = useState<any>(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Function to decode a JWT token without any external libraries
  const decodeToken = (token: string) => {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid token format');
      }
      
      // Decode the payload (second part)
      const payload = parts[1];
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      
      return JSON.parse(jsonPayload);
    } catch (e) {
      console.error('Error decoding token:', e);
      return { error: 'Failed to decode token' };
    }
  };

  const checkToken = async () => {
    setTokenLoading(true);
    setError(null);
    
    try {
      // Get the raw token
      const token = await getAuthToken(true); // Force refresh to ensure we have latest claims
      
      if (!token) {
        throw new Error('Could not retrieve authentication token');
      }
      
      // Decode and display token info
      const decodedToken = decodeToken(token);
      setTokenInfo(decodedToken);
    } catch (err) {
      console.error('Error checking token:', err);
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setTokenLoading(false);
    }
  };

  // Test the sample admin API endpoint
  const testAdminApi = async () => {
    setApiLoading(true);
    setApiError(null);
    setApiResponse(null);
    
    try {
      const token = await getAuthToken();
      
      if (!token) {
        throw new Error('Could not retrieve authentication token');
      }
      
      // Call the sample admin API
      const response = await fetch('/api/admin/example', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'API request failed');
      }
      
      setApiResponse(data);
    } catch (err) {
      console.error('Error testing admin API:', err);
      setApiError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setApiLoading(false);
    }
  };

  // Force token refresh when component mounts
  useEffect(() => {
    if (user) {
      checkToken();
    }
  }, [user]);

  if (loading) {
    return (
      <Layout title="Admin Auth Check">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading authentication data...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout title="Admin Auth Check">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-red-600 mb-4">Not Authenticated</h2>
          <p className="mb-6">You need to be signed in to check admin status.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Admin Auth Check">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Admin Authentication Check</h1>
        
        <Card className="mb-6 p-6">
          <h2 className="text-xl font-semibold mb-4">Authentication Status</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-gray-600 mb-1">User:</p>
              <p className="font-medium">{user.email}</p>
            </div>
            <div>
              <p className="text-gray-600 mb-1">User ID:</p>
              <p className="font-medium">{user.uid}</p>
            </div>
          </div>
          
          <div className="mb-6">
            <p className="text-gray-600 mb-1">Admin Status:</p>
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              isAdmin 
                ? 'bg-green-100 text-green-800 dark:bg-green-800/20 dark:text-green-400' 
                : 'bg-red-100 text-red-800 dark:bg-red-800/20 dark:text-red-400'
            }`}>
              {isAdmin ? 'Admin ✓' : 'Not Admin ✗'}
            </div>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <Button 
              onClick={checkToken} 
              disabled={tokenLoading}
            >
              {tokenLoading ? 'Refreshing...' : 'Refresh Token Info'}
            </Button>
            
            <Button 
              onClick={testAdminApi} 
              disabled={apiLoading}
              variant="secondary"
            >
              {apiLoading ? 'Testing...' : 'Test Admin API'}
            </Button>
          </div>
          
          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
        </Card>
        
        {tokenInfo && (
          <Card className="mb-6 p-6">
            <h2 className="text-xl font-semibold mb-4">JWT Token Information</h2>
            
            <div className="mb-4">
              <p className="text-gray-600 mb-1">Claims:</p>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-md p-4 overflow-auto">
                <pre className="text-sm whitespace-pre-wrap break-words">
                  {JSON.stringify(tokenInfo, null, 2)}
                </pre>
              </div>
            </div>
            
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md p-4 mb-4">
              <p className="text-yellow-800 dark:text-yellow-400 font-medium mb-2">Admin Claim Status:</p>
              <p className="text-yellow-700 dark:text-yellow-300">
                {tokenInfo.isAdmin === true 
                  ? '✓ isAdmin is set to TRUE in the token' 
                  : '✗ isAdmin is not set to TRUE in the token'}
              </p>
              {tokenInfo.isAdmin !== true && (
                <div className="mt-2">
                  <p className="text-yellow-700 dark:text-yellow-300">
                    This indicates the claim has not been properly set in Firebase or your token needs refreshing.
                  </p>
                </div>
              )}
            </div>
          </Card>
        )}
        
        {/* API Test Response */}
        {(apiResponse || apiError) && (
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Admin API Test Results</h2>
            
            {apiError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
                <p className="font-medium">Error:</p>
                <p>{apiError}</p>
              </div>
            )}
            
            {apiResponse && (
              <div className="mb-4">
                <p className="text-gray-600 mb-1">Response:</p>
                <div className="bg-gray-50 dark:bg-gray-800 rounded-md p-4 overflow-auto">
                  <pre className="text-sm whitespace-pre-wrap break-words">
                    {JSON.stringify(apiResponse, null, 2)}
                  </pre>
                </div>
                
                {apiResponse.success && (
                  <div className="mt-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
                    <p className="font-medium">✓ Admin API access confirmed</p>
                    <p>The API successfully verified your admin privileges.</p>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}
      </div>
    </Layout>
  );
} 