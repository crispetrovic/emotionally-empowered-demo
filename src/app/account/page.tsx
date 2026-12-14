'use client';

import { useState } from 'react';
import Layout from '@/components/layout/Layout';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Account() {
  const { user, logout, isAdmin } = useAuth();
  const router = useRouter();
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

  const handleSignOut = async () => {
    await logout();
    router.push('/signin');
  };

  const timezones = Intl.supportedValuesOf('timeZone');

  return (
    <Layout title="My Account" showBack={true} showNavigation={false}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-2">Account Settings</h2>
              <p className="text-gray-600">
                {user?.email}
              </p>
              
              {/* Admin Status Badge */}
              <div className="mt-3 flex items-center">
                <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  isAdmin 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {isAdmin ? 'Admin' : 'User'}
                </div>
                
                {isAdmin && (
                  <Link 
                    href="/admin/auth-check" 
                    className="ml-3 text-sm text-indigo-600 hover:text-indigo-500"
                  >
                    Verify Admin Status
                  </Link>
                )}
              </div>
            </div>

            <div className="border-t border-gray-100 pt-6">
              <h3 className="text-md font-semibold mb-2">Timezone</h3>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-sm text-gray-500">
                Your current timezone is used for entry timestamps.
              </p>
            </div>

            <div className="border-t border-gray-100 pt-6">
              <button
                onClick={handleSignOut}
                className="w-full bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
} 