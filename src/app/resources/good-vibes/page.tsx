'use client';

import { useEffect, useState } from 'react';
import { doc, updateDoc, getFirestore, getDoc, setDoc } from 'firebase/firestore';
import { auth, app } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { useSwipeable } from 'react-swipeable';
import { motion, AnimatePresence } from 'framer-motion';
import VibeSetModal from '@/components/VibeSetModal';
import { useRouter } from 'next/navigation';
import LoadingHeart from '@/components/ui/LoadingHeart';

interface Vibe {
  id: string;
  message: string;
}

export default function GoodVibes() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [vibes, setVibes] = useState<Vibe[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [direction, setDirection] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const fetchVibes = async () => {
      if (authLoading) {
        console.log('Auth is still loading...');
        return;
      }

      if (!user) {
        console.log('No user logged in');
        setLoading(false);
        return;
      }

      setError(null);
      
      try {
        console.log('Fetching vibes from API...');
        let response;
        if (user) {
          const token = await user.getIdToken();
          response = await fetch('/api/vibes', {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
        } else {
          response = await fetch('/api/vibes');
        }
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Received vibes:', data.vibes.length);
        
        if (!data.vibes || !Array.isArray(data.vibes)) {
          throw new Error('Invalid response format');
        }

        setVibes(data.vibes);
      } catch (error) {
        console.error('Error fetching vibes:', error);
        setError('Unable to load vibes. Please try again later.');
        if (error instanceof Error) {
          setError(`Error: ${error.message}`);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchVibes();
  }, [authLoading, user]);

  const updateUserVibe = async (vibe: Vibe) => {
    if (!user) {
      console.error('No user object available');
      setError('User not found. Please try signing in again.');
      return;
    }

    try {
      const token = await user.getIdToken();
      
      const response = await fetch('/api/user/vibe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ vibe: vibe.message })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update vibe');
      }

      setShowModal(true);
    } catch (error) {
      console.error('Error updating user vibe:', error);
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError('Unable to update your vibe. Please try again.');
      }
    }
  };

  const handleModalClose = () => {
    setShowModal(false);
    router.push('/home'); // Redirect to home page after setting vibe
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

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingHeart />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-lg text-gray-600 mb-4">Please sign in to view good vibes</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-lg text-red-600 mb-4">{error}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="px-4 py-2 bg-purple-100 text-purple-600 rounded-lg hover:bg-purple-200"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (vibes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-lg text-gray-600">No vibes available at the moment</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col items-center justify-center">
        <div 
          {...handlers} 
          className="relative w-full max-w-[300px] h-[400px] touch-pan-y"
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
              className={`
                absolute inset-0 rounded-xl shadow-xl p-8 
                flex flex-col items-center justify-center text-center
                bg-gradient-to-br from-purple-100 via-pink-100 to-purple-200
                hover:from-purple-200 hover:via-pink-200 hover:to-purple-300
                transition-colors duration-300
                backdrop-blur-sm
                border border-white/20
                ${currentIndex % 4 === 0 ? 'from-purple-100 via-pink-100 to-purple-200' : 
                  currentIndex % 4 === 1 ? 'from-blue-100 via-purple-100 to-pink-200' :
                  currentIndex % 4 === 2 ? 'from-pink-100 via-rose-100 to-orange-200' :
                  'from-indigo-100 via-purple-100 to-pink-200'}
              `}
              onClick={() => updateUserVibe(vibes[currentIndex])}
            >
              <div className="absolute inset-0 rounded-xl bg-white/10 backdrop-blur-[2px]"></div>
              <div className="relative z-10">
                <p className="text-xl font-medium text-gray-800 mb-4">
                  {vibes[currentIndex]?.message}
                </p>
                <p className="text-sm text-gray-600 mt-4 opacity-75">
                  Tap to set as your vibe
                </p>
              </div>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1">
                {vibes.length > 1 && Array.from({ length: Math.min(5, vibes.length) }).map((_, i) => (
                  <div 
                    key={i}
                    className={`
                      w-1.5 h-1.5 rounded-full transition-all duration-300
                      ${i === currentIndex % 5 ? 'bg-purple-500 w-3' : 'bg-purple-300'}
                    `}
                  />
                ))}
              </div>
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
            className="px-4 py-2 rounded-lg bg-purple-100 text-purple-600 disabled:opacity-50
                     hover:bg-purple-200 transition-colors duration-300"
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
            className="px-4 py-2 rounded-lg bg-purple-100 text-purple-600 disabled:opacity-50
                     hover:bg-purple-200 transition-colors duration-300"
          >
            Next
          </button>
        </div>
      </div>

      <VibeSetModal
        isOpen={showModal}
        onClose={handleModalClose}
        vibe={vibes[currentIndex]?.message || ''}
      />
    </div>
  );
} 