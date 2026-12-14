'use client';

import Link from 'next/link';
import Button from './Button';

const PremiumFeatureNotice = () => {
  return (
    <div className="bg-purple-50 rounded-lg p-6 border border-purple-200 text-center">
      <h2 className="text-xl font-semibold text-purple-900 mb-4">
        Premium Feature:
      </h2>
      <p className="text-purple-800 mb-6">
        This lesson content is available exclusively to premium members. Upgrade your account to access all lessons and features.
      </p>
      <Link href="/subscription">
        <Button>
          Upgrade Your Account
        </Button>
      </Link>
    </div>
  );
};

export default PremiumFeatureNotice; 