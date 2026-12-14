'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import LoadingHeart from '@/components/ui/LoadingHeart';

interface UserData {
  currentVibe?: string;
  vibeUpdatedAt?: string;
}

const vibes = [
  { id: 'productive', label: '💪 Productive', color: 'bg-green-100 text-green-800' },
  { id: 'creative', label: '🎨 Creative', color: 'bg-purple-100 text-purple-800' },
  { id: 'relaxed', label: '😌 Relaxed', color: 'bg-blue-100 text-blue-800' },
  { id: 'focused', label: '🎯 Focused', color: 'bg-yellow-100 text-yellow-800' },
];

export default function VibeSelector() {
  const { user } = useAuth();
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const token = await user.getIdToken();
        const response = await fetch('/api/user/data', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch user data');
        }

        const { userData } = await response.json();
        setUserData(userData);
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [user]);

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-6 shadow-sm">
        <LoadingHeart />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg p-6 shadow-sm">
      <div className="flex flex-col items-center text-center">
        <h2 className="text-xl font-semibold mb-4">Your Current Vibe</h2>
        {userData?.currentVibe ? (
          <>
            <p className="text-lg text-gray-800 mb-4">{userData.currentVibe}</p>
            <p className="text-sm text-gray-500 mb-4">
              Last updated: {new Date(userData.vibeUpdatedAt || '').toLocaleDateString()}
            </p>
          </>
        ) : (
          <p className="text-gray-600 mb-4">No vibe set yet</p>
        )}
        <button
          onClick={() => router.push('/resources/good-vibes')}
          className="px-4 py-2 bg-purple-100 text-purple-600 rounded-lg hover:bg-purple-200 transition-colors duration-300"
        >
          {userData?.currentVibe ? 'Change Your Vibe' : 'Set Your Vibe'}
        </button>
      </div>
    </div>
  );
} 