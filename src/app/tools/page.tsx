'use client';

import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Link from 'next/link';
import { FaBook, FaHeart, FaSearch } from 'react-icons/fa';
import { ComponentType } from 'react';

export default function ToolsPage() {
  const BookIcon = FaBook as ComponentType<{ className?: string }>;
  const HeartIcon = FaHeart as ComponentType<{ className?: string }>;
  const SearchIcon = FaSearch as ComponentType<{ className?: string }>;
  
  return (
    <Layout title="Tools">
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link href="/empowerment-plan/view">
            <Card className="h-full transition-transform hover:scale-[1.02] cursor-pointer hover:border-purple-100 dark:hover:border-purple-800 theme-transition">
              <div className="flex flex-col items-center p-6 text-center">
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mb-4 theme-transition">
                  <BookIcon className="w-8 h-8 text-purple-600 dark:text-purple-400 theme-transition" />
                </div>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-2 theme-transition">Empowerment Plans</h2>
                <p className="text-gray-600 dark:text-gray-300 theme-transition">
                  View and manage your empowerment plans to stay on track with your emotional growth journey.
                </p>
              </div>
            </Card>
          </Link>

          <Link href="/positive-affirmation/view">
            <Card className="h-full transition-transform hover:scale-[1.02] cursor-pointer hover:border-purple-100 dark:hover:border-purple-800 theme-transition">
              <div className="flex flex-col items-center p-6 text-center">
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mb-4 theme-transition">
                  <HeartIcon className="w-8 h-8 text-purple-600 dark:text-purple-400 theme-transition" />
                </div>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-2 theme-transition">Positive Affirmations</h2>
                <p className="text-gray-600 dark:text-gray-300 theme-transition">
                  Access your collection of positive affirmations to boost your mood and maintain emotional well-being.
                </p>
              </div>
            </Card>
          </Link>
          
          <Link href="/root-cause-analysis/view">
            <Card className="h-full transition-transform hover:scale-[1.02] cursor-pointer hover:border-purple-100 dark:hover:border-purple-800 theme-transition">
              <div className="flex flex-col items-center p-6 text-center">
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mb-4 theme-transition">
                  <SearchIcon className="w-8 h-8 text-purple-600 dark:text-purple-400 theme-transition" />
                </div>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-2 theme-transition">Root Cause Analyses</h2>
                <p className="text-gray-600 dark:text-gray-300 theme-transition">
                  Review your root cause analyses to better understand the underlying patterns affecting your emotions.
                </p>
              </div>
            </Card>
          </Link>
        </div>
      </div>
    </Layout>
  );
} 