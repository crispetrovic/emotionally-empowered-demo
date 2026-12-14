'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useSwipeable } from 'react-swipeable';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from '@/components/layout/Layout';
import { useAuth } from '@/context/AuthContext';
import LoadingHeart from '@/components/ui/LoadingHeart';
import SignInPrompt from '@/components/auth/SignInPrompt';
import { useOnboarding } from '@/context/OnboardingContext';
import { TOUR_IDS } from '@/components/onboarding/tours';

interface Vibe {
  id: string;
  message: string;
}

export default function GoodVibesPage() {
  const [vibes, setVibes] = useState<Vibe[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [direction, setDirection] = useState(0);
  const { user, loading: authLoading } = useAuth();
  const { currentTourId, startOnboarding } = useOnboarding();

  useEffect(() => {
    fetchVibes();
  }, []);

  const fetchVibes = async () => {
    try {
      const vibesCollection = collection(db, 'vibes');
      const vibesSnapshot = await getDocs(vibesCollection);
      const vibesList = vibesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Vibe[];
      
      // Shuffle the vibes
      const shuffledVibes = [...vibesList].sort(() => Math.random() - 0.5);
      setVibes(shuffledVibes);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching vibes:', error);
      setLoading(false);
    }
  };

  const updateUserVibe = async (vibe: Vibe) => {
    if (!user?.uid) return;

    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        currentVibe: vibe.message,
        vibeUpdatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating user vibe:', error);
    }
  };

  const handlers = useSwipeable({
    onSwipedLeft: () => {
      if (currentIndex < vibes.length - 1) {
        setDirection(1);
        setCurrentIndex(prev => prev + 1);
      }
    },
    onSwipedRight: () => {
      if (currentIndex > 0) {
        setDirection(-1);
        setCurrentIndex(prev => prev - 1);
      }
    },
    trackMouse: true
  });

  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 1000 : -1000,
      opacity: 0
    })
  };

  if (loading || authLoading) {
    return <LoadingHeart />;
  }

  if (!user) {
    return <SignInPrompt />;
  }

  return (
    <Layout title="Good Vibes">
      <div className="container mx-auto px-4 py-8">
        <div className="vibe-selector">
          <div 
            {...handlers} 
            className="relative w-full max-w-md aspect-[3/4] touch-pan-y"
          >
            <AnimatePresence initial={false} custom={direction}>
              <motion.div
                key={currentIndex}
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { type: "spring", stiffness: 300, damping: 30 },
                  opacity: { duration: 0.2 }
                }}
                className="absolute inset-0 bg-white rounded-xl shadow-xl p-8 flex flex-col items-center justify-center text-center"
                onClick={() => updateUserVibe(vibes[currentIndex])}
              >
                <p className="text-2xl font-medium text-gray-800 mb-4">
                  {vibes[currentIndex]?.message}
                </p>
                <p className="text-sm text-gray-500 mt-4">
                  Tap to set as your vibe
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-8 flex gap-4">
            <button
              onClick={() => {
                if (currentIndex > 0) {
                  setDirection(-1);
                  setCurrentIndex(prev => prev - 1);
                }
              }}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-lg bg-purple-100 text-purple-600 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => {
                if (currentIndex < vibes.length - 1) {
                  setDirection(1);
                  setCurrentIndex(prev => prev + 1);
                }
              }}
              disabled={currentIndex === vibes.length - 1}
              className="px-4 py-2 rounded-lg bg-purple-100 text-purple-600 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>

        <div className="vibe-history mt-8">
          {/* Vibe history component will go here */}
        </div>
      </div>
    </Layout>
  );
} 