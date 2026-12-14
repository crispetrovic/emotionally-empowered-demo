'use client';

// Disable static optimization of this page to prevent context provider issues during build
export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function NotFound() {
  // Use state to track whether component has mounted (is running on client)
  const [mounted, setMounted] = useState(false);

  // Only run effects on client-side
  useEffect(() => {
    setMounted(true);
    
    // Log for debugging
    console.log('[NOT-FOUND] Component mounted on client side');
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-50">
      <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-md text-center">
        <h1 className="text-3xl font-bold text-indigo-600 mb-4">404</h1>
        <h2 className="text-xl font-semibold mb-4">Page Not Found</h2>
        <p className="text-gray-600 mb-6">
          Sorry, the page you're looking for doesn't exist or has been moved.
        </p>

        <Link href="/" className="inline-block px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition">
          Return Home
        </Link>
      </div>
    </div>
  );
} 