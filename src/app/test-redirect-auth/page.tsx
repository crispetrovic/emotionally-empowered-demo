"use client";

import { useAuth } from "@/context/AuthContext";
import { useState, useEffect } from "react";
import Link from "next/link";

export default function TestRedirectAuth() {
  const { user, signInWithGoogle, loading } = useAuth();
  const [logs, setLogs] = useState<string[]>([]);
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [redirectState, setRedirectState] = useState<string>("Not detected");

  useEffect(() => {
    // Log initialization
    const initDiagnostics = async () => {
      addLog("Page loaded, initializing diagnostics");
      try {
        addLog("Diagnostics initialized");
        
        // Check if we have a redirect in progress
        try {
          const redirectStarted = sessionStorage.getItem('auth_redirect_started');
          const redirectProvider = sessionStorage.getItem('auth_redirect_provider');
          
          if (redirectStarted) {
            const started = new Date(parseInt(redirectStarted)).toLocaleTimeString();
            setRedirectState(`Redirect in progress since ${started} for ${redirectProvider || 'unknown'}`);
            addLog(`Detected redirect in progress since ${started}`);
            
            // Log this to diagnostics
        }
        } catch (e) {
          addLog(`Error checking redirect state: ${e}`);
        }
        
        // Device detection
        const isMobile = /iPhone|iPad|iPod|Android/.test(navigator.userAgent);
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
        const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
        const isInAppBrowser = /FBAN|FBAV|Instagram|Line|KAKAOTALK|NAVER|zalo|Twitter|WKWebView/.test(navigator.userAgent);
        
        const deviceInfoObj = {
          isMobile,
          isIOS,
          isSafari,
          isInAppBrowser,
          userAgent: navigator.userAgent,
          screen: {
            width: window.screen.width,
            height: window.screen.height
          }
        };
        
        setDeviceInfo(deviceInfoObj);
        addLog(`Device info collected: ${isIOS ? 'iOS' : ''} ${isMobile ? 'Mobile' : 'Desktop'} ${isSafari ? 'Safari' : ''}`);
      } catch (error) {
        addLog(`Error initializing diagnostics: ${error}`);
      }
    };

    initDiagnostics();
  }, []);

  const addLog = (message: string) => {
    setLogs((prevLogs) => [...prevLogs, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const handleGoogleSignIn = async () => {
    addLog("Starting Google sign in with redirect");
    try {
      // IMPORTANT: Using signInWithGoogle from AuthContext which implements the backend OAuth flow
      // This is necessary for mobile compatibility, especially on iOS where sessionStorage is cleared during redirects
      await signInWithGoogle();
      // This code may not execute as the page will redirect to /api/auth/google/start
      addLog("Sign in function completed (this may not show due to redirect)");
    } catch (error) {
      addLog(`Error during sign in: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const clearRedirectState = () => {
    try {
      sessionStorage.removeItem('auth_redirect_started');
      sessionStorage.removeItem('auth_redirect_provider');
      setRedirectState("Not detected");
      addLog("Cleared redirect state from session storage");
    } catch (e) {
      addLog(`Error clearing redirect state: ${e}`);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Test Redirect Authentication</h1>
      
      <div className="mb-6 p-4 bg-gray-100 rounded">
        <h2 className="text-lg font-semibold mb-2">Auth Status</h2>
        <p>Loading: {loading ? "Yes" : "No"}</p>
        <p>User: {user ? `${user.displayName} (${user.email})` : "Not signed in"}</p>
        <p>Redirect State: {redirectState}</p>
        <button
          onClick={clearRedirectState}
          className="mt-2 bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 text-sm rounded"
        >
          Clear Redirect State
        </button>
      </div>

      <div className="mb-6">
        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
        >
          {loading ? "Loading..." : "Sign in with Google (Redirect)"}
        </button>
        
        <Link href="/signin" className="ml-4 text-blue-500 hover:text-blue-700">
          Go to main signin page
        </Link>
      </div>

      {deviceInfo && (
        <div className="mb-6 p-4 bg-gray-100 rounded">
          <h2 className="text-lg font-semibold mb-2">Device Info</h2>
          <div className="bg-white p-3 rounded overflow-x-auto">
            <pre className="text-xs">{JSON.stringify(deviceInfo, null, 2)}</pre>
          </div>
        </div>
      )}

      <div className="p-4 bg-gray-100 rounded">
        <h2 className="text-lg font-semibold mb-2">Logs</h2>
        <div className="bg-white p-3 rounded max-h-80 overflow-y-auto">
          {logs.length === 0 ? (
            <p className="text-gray-500">No logs yet</p>
          ) : (
            <ul className="space-y-1">
              {logs.map((log, index) => (
                <li key={index} className="font-mono text-sm">
                  {log}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
} 