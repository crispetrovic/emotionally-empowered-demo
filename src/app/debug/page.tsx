'use client';

import { useState } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { EmotionsProvider } from '@/context/EmotionsContext';
import { EntriesProvider } from '@/context/EntriesContext';
import { OnboardingProvider } from '@/context/OnboardingContext';
import { LoadingProvider } from '@/context/LoadingContext';

// Simple component to test rendering
function TestComponent() {
  return (
    <div className="p-4 bg-green-100 rounded-md">
      <h3 className="font-bold">Test Component</h3>
      <p>This component rendered successfully!</p>
    </div>
  );
}

export default function DebugPage() {
  const [activeTest, setActiveTest] = useState<string | null>(null);
  
  // Function to test individual providers
  const renderTest = (testName: string) => {
    console.log(`[DEBUG] Testing ${testName}`);
    try {
      switch (testName) {
        case 'basic':
          return <TestComponent />;
        case 'auth':
          return <AuthProvider><TestComponent /></AuthProvider>;
        case 'loading':
          return <LoadingProvider><TestComponent /></LoadingProvider>;
        case 'emotions':
          return <AuthProvider><LoadingProvider><EmotionsProvider><TestComponent /></EmotionsProvider></LoadingProvider></AuthProvider>;
        case 'entries':
          return <AuthProvider><LoadingProvider><EmotionsProvider><EntriesProvider><TestComponent /></EntriesProvider></EmotionsProvider></LoadingProvider></AuthProvider>;
        case 'onboarding':
          return <AuthProvider><LoadingProvider><EmotionsProvider><EntriesProvider><OnboardingProvider><TestComponent /></OnboardingProvider></EntriesProvider></EmotionsProvider></LoadingProvider></AuthProvider>;
        default:
          return <div>Select a test</div>;
      }
    } catch (error) {
      console.error(`[DEBUG] Error rendering ${testName}:`, error);
      return (
        <div className="p-4 bg-red-100 border border-red-400 rounded-md">
          <h3 className="font-bold text-red-700">Error</h3>
          <p>{error instanceof Error ? error.message : 'Unknown error'}</p>
        </div>
      );
    }
  };
  
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Debug Page</h1>
      <p className="mb-4">This page helps diagnose rendering issues with different providers.</p>
      
      <div className="mb-6 flex flex-wrap gap-2">
        <button 
          onClick={() => setActiveTest('basic')}
          className={`px-3 py-1 rounded ${activeTest === 'basic' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
        >
          Basic Component
        </button>
        <button 
          onClick={() => setActiveTest('auth')}
          className={`px-3 py-1 rounded ${activeTest === 'auth' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
        >
          Auth Provider
        </button>
        <button 
          onClick={() => setActiveTest('loading')}
          className={`px-3 py-1 rounded ${activeTest === 'loading' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
        >
          Loading Provider
        </button>
        <button 
          onClick={() => setActiveTest('emotions')}
          className={`px-3 py-1 rounded ${activeTest === 'emotions' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
        >
          Emotions Provider
        </button>
        <button 
          onClick={() => setActiveTest('entries')}
          className={`px-3 py-1 rounded ${activeTest === 'entries' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
        >
          Entries Provider
        </button>
        <button 
          onClick={() => setActiveTest('onboarding')}
          className={`px-3 py-1 rounded ${activeTest === 'onboarding' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
        >
          Onboarding Provider
        </button>
      </div>
      
      <div className="border rounded-md p-4">
        <h2 className="text-lg font-semibold mb-2">Test Results</h2>
        <div className="bg-gray-50 p-4 rounded-md min-h-[100px]">
          {activeTest ? renderTest(activeTest) : <p>Select a test to run</p>}
        </div>
      </div>
      
      <div className="mt-6">
        <h2 className="text-lg font-semibold mb-2">Environment Information</h2>
        <pre className="bg-gray-100 p-4 rounded-md text-sm overflow-auto">
          {`Next.js Version: ${process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ? 'Production' : 'Development'}
Node Environment: ${process.env.NODE_ENV}
Browser: ${typeof window !== 'undefined' ? window.navigator.userAgent : 'Server'}`}
        </pre>
      </div>
    </div>
  );
} 