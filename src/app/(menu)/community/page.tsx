'use client';

import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Link from 'next/link';

export default function CommunityPage() {
  return (
    <Layout title="Community" showBack={true} showNavigation={false}>
      <Card className="bg-purple-50 border border-purple-100">
        <div className="text-center mb-4">
          <h2 className="text-xl font-semibold text-purple-800 mb-2">
            Coming Soon!
          </h2>
          <p className="text-purple-700">
            We're building an emotionally empowered community where you can connect with others on similar journeys.
          </p>
        </div>
        
        <div className="bg-white rounded-lg p-4 mb-4">
          <h3 className="font-medium text-gray-800 mb-2">What to expect:</h3>
          <ul className="space-y-2 text-gray-600">
            <li>• Connect with like-minded individuals</li>
            <li>• Share your emotional growth journey</li>
            <li>• Participate in group challenges</li>
            <li>• Access exclusive community resources</li>
            <li>• Get support from peers and mentors</li>
          </ul>
        </div>
        
        <div className="bg-white rounded-lg p-4">
          <h3 className="font-medium text-gray-800 mb-2">Pre-register for early access</h3>
          <div className="flex mb-3">
            <input 
              type="email" 
              placeholder="Your email address" 
              className="flex-1 px-3 py-2 border border-gray-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <button className="bg-purple-600 text-white px-4 py-2 rounded-r-lg hover:bg-purple-700">
              Register
            </button>
          </div>
          <p className="text-xs text-gray-500">
            We'll notify you when the community launches. No spam, we promise!
          </p>
        </div>
      </Card>
      
      <div className="mt-6">
        <Link href="/home" className="text-purple-600 font-medium">
          ← Back to Home
        </Link>
      </div>
    </Layout>
  );
}
