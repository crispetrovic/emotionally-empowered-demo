'use client';

import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

export default function SubscriptionCancelPage() {
  const router = useRouter();

  return (
    <Layout title="Subscription Canceled">
      <Card>
        <div className="text-center py-8">
          <h2 className="text-2xl font-bold text-purple-700 mb-4">Subscription Not Completed</h2>
          
          <p className="mb-8 text-gray-700">
            Your subscription process was not completed. You can continue using the free plan
            with up to 5 entries, or choose to upgrade at any time.
          </p>
          
          <div className="space-y-4">
            <Button onClick={() => router.push('/home')} className="w-full md:w-auto">
              Return to Home
            </Button>
            
            <Button 
              onClick={() => router.push('/make-entry')} 
              variant="outline"
              className="w-full md:w-auto"
            >
              Create an Entry
            </Button>
          </div>
        </div>
      </Card>
    </Layout>
  );
} 