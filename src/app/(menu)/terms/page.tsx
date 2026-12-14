'use client';

import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Link from 'next/link';

export default function TermsPage() {
  return (
    <Layout title="Terms & Conditions" showBack={true} showNavigation={false}>
      <Card>
        <h2 className="text-xl font-semibold text-purple-700 mb-4">
          Terms and Conditions
        </h2>
        
        <div className="space-y-4 text-gray-700">
          <p>
            Welcome to the Emotionally-Empowered App. By using our application, you agree to these Terms and Conditions.
          </p>
          
          <h3 className="font-medium text-gray-800">1. Acceptance of Terms</h3>
          <p>
            By accessing or using the Emotionally-Empowered App, you agree to be bound by these Terms and Conditions and our Privacy Policy.
          </p>
          
          <h3 className="font-medium text-gray-800">2. User Accounts</h3>
          <p>
            You are responsible for maintaining the confidentiality of your account information and for all activities that occur under your account.
          </p>
          
          <h3 className="font-medium text-gray-800">3. User Content</h3>
          <p>
            You retain all rights to the content you create within the app. We do not claim ownership of your entries or other content.
          </p>
          
          <h3 className="font-medium text-gray-800">4. Privacy</h3>
          <p>
            Your privacy is important to us. Our Privacy Policy explains how we collect, use, and protect your personal information.
          </p>
          
          <h3 className="font-medium text-gray-800">5. Premium Features</h3>
          <p>
            Some features of the app require a premium subscription. Subscription terms and payment details are provided at the time of purchase.
          </p>
          
          <h3 className="font-medium text-gray-800">6. Limitation of Liability</h3>
          <p>
            The Emotionally-Empowered App is not a substitute for professional mental health services. We are not responsible for any decisions made based on the use of our app.
          </p>
          
          <h3 className="font-medium text-gray-800">7. Changes to Terms</h3>
          <p>
            We reserve the right to modify these Terms and Conditions at any time. Continued use of the app after changes constitutes acceptance of the new terms.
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
