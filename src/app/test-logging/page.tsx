"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function TestLogging() {
  const [logs, setLogs] = useState<string[]>([]);
  const [testResponse, setTestResponse] = useState<string>("");

  useEffect(() => {
    // Initialize logs on page load
    const initLogs = async () => {
      addLog("Page loaded");
      try {
        // [2025-01-05] Removed auth diagnostics call
        addLog("Diagnostics initialized");
      } catch (error) {
        addLog(`Error initializing diagnostics: ${error}`);
      }
    };

    initLogs();
  }, []);

  const addLog = (message: string) => {
    setLogs((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const handleTestLog = async () => {
    addLog("Sending test log...");
    try {
      // [2025-01-05] Removed auth diagnostics call
      addLog("Test log sent successfully");
    } catch (error) {
      addLog(`Error sending test log: ${error}`);
    }
  };

  const handleTestEndpoint = async () => {
    addLog("Testing log endpoint directly...");
    try {
      const response = await fetch("/api/debug/test-log");
      const data = await response.json();
      setTestResponse(JSON.stringify(data, null, 2));
      addLog(`Endpoint test ${data.success ? "succeeded" : "failed"}`);
    } catch (error) {
      addLog(`Error testing endpoint: ${error}`);
      setTestResponse(String(error));
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Test Diagnostic Logging</h1>

      <div className="space-y-4 mb-6">
        <button
          onClick={handleTestLog}
          className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded mr-4"
        >
          Send Test Log
        </button>

        <button
          onClick={handleTestEndpoint}
          className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded"
        >
          Test Log Endpoint
        </button>
      </div>

      {testResponse && (
        <div className="mb-6 p-4 bg-gray-100 rounded">
          <h2 className="text-lg font-semibold mb-2">Endpoint Response</h2>
          <pre className="bg-white p-3 rounded overflow-x-auto">{testResponse}</pre>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

        <div className="p-4 bg-gray-100 rounded">
          <h2 className="text-lg font-semibold mb-2">Navigation</h2>
          <ul className="space-y-2">
            <li>
              <Link href="/test-redirect-auth" className="text-blue-500 hover:text-blue-700">
                Go to test redirect auth page
              </Link>
            </li>
            <li>
              <Link href="/signin" className="text-blue-500 hover:text-blue-700">
                Go to main signin page
              </Link>
            </li>
            <li>
              <Link href="/" className="text-blue-500 hover:text-blue-700">
                Go to home page
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
} 