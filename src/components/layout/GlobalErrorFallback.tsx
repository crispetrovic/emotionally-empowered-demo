'use client';

import Button from '@/components/ui/Button';

// [2024-06-09] Created as client component to fix server component boundary violation
export const GlobalErrorFallback = () => (
  <div className="p-4 bg-red-50 border border-red-200 rounded-lg m-4">
    <h2 className="text-xl font-bold text-red-700 mb-2">Something went wrong</h2>
    <p className="text-red-600 mb-4">
      We encountered an error while rendering the application.
    </p>
    <Button
      onClick={() => window.location.reload()}
      className="bg-red-600 hover:bg-red-700 text-white"
    >
      Reload Page
    </Button>
  </div>
);

export default GlobalErrorFallback; 