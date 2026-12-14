'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/layout/Layout';
import { useAuth } from '@/context/AuthContext';
import LoadingHeart from '@/components/ui/LoadingHeart';
import SignInPrompt from '@/components/auth/SignInPrompt';
import { useOnboarding } from '@/context/OnboardingContext';
import { TOUR_IDS } from '@/components/onboarding/tours';

export default function EmotionsPage() {
  const { user, loading } = useAuth();
  const { currentTourId } = useOnboarding();

  if (loading) {
    return <LoadingHeart />;
  }

  if (!user) {
    return <SignInPrompt />;
  }

  return (
    <Layout title="Emotions">
      <div className="container mx-auto px-4 py-8">
        <div className="emotion-tracker">
          {/* Emotion tracking component will go here */}
        </div>
        <div className="emotion-chart mt-8">
          {/* Emotion chart component will go here */}
        </div>
      </div>
    </Layout>
  );
} 