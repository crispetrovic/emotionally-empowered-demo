'use client';

import { useState } from 'react';
// [2025-01-05] Removed auth flow tracer import
import { useAuth } from '@/context/AuthContext';

interface AuthDebugButtonProps {
  className?: string;
}

/**
 * AuthDebugButton component
 * 
 * This debug component provides a way to download or upload the auth trace logs
 * to help diagnose authentication issues.
 */
export default function AuthDebugButton({ className = '' }: AuthDebugButtonProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState<boolean | null>(null);
  const { user } = useAuth();

  const handleDownloadTraces = async () => {
    setIsDownloading(true);
    try {
      // Add a trace event for the export
    // [2025-01-05] Removed auth flow tracer call
// Download the trace logs
    // [2025-01-05] Removed auth flow tracer call
} catch (error) {
      console.error('Error downloading trace logs:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleUploadTraces = async () => {
    setIsUploading(true);
    setUploadSuccess(null);
    try {
      // Add a trace event for the upload
    // [2025-01-05] Removed auth flow tracer call
// Upload the trace logs
      const success = await
    // [2025-01-05] Removed auth flow tracer call
setUploadSuccess(success);
    } catch (error) {
      console.error('Error uploading trace logs:', error);
      setUploadSuccess(false);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex space-x-2">
        <button
          onClick={handleDownloadTraces}
          disabled={isDownloading}
          className="px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50"
        >
          {isDownloading ? 'Downloading...' : 'Download Auth Logs'}
        </button>
        
        <button
          onClick={handleUploadTraces}
          disabled={isUploading}
          className="px-3 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors disabled:opacity-50"
        >
          {isUploading ? 'Uploading...' : 'Upload Auth Logs'}
        </button>
      </div>
      
      {uploadSuccess !== null && (
        <div className={`mt-2 px-3 py-2 rounded-md text-sm ${
          uploadSuccess 
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
        } theme-transition`}>
          {uploadSuccess 
            ? 'Logs uploaded successfully! Analyze them in the admin dashboard.' 
            : 'Failed to upload logs. Please try again.'}
        </div>
      )}
      
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 theme-transition">
        These tools help diagnose authentication issues. Download logs to your device or upload them to our server for analysis.
      </p>
    </div>
  );
} 