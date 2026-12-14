import Link from 'next/link';
import { motion } from 'framer-motion';

interface CurrentVibeProps {
  userData: {
    currentVibe?: string;
    vibeUpdatedAt?: Date;
    vibe?: { current?: string };
  } | null;
}

export default function CurrentVibe({ userData }: CurrentVibeProps) {
  return (
    <div className="w-full sm:max-w-2xl mx-auto mb-8 px-2">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative bg-gradient-to-br from-purple-100 via-pink-100 to-purple-200
                 dark:from-purple-900/70 dark:via-purple-800/70 dark:to-purple-900/70
                 rounded-xl shadow-md dark:shadow-lg p-6 theme-transition"
      >
        <div className="flex flex-col items-center text-center">
          <h3 className="text-sm font-medium text-purple-600 dark:text-purple-300 mb-2 theme-transition">
            YOUR CURRENT VIBE
          </h3>
          <p className="text-xl font-medium text-gray-800 dark:text-white mb-2 theme-transition">
            {userData?.vibe?.current || userData?.currentVibe || 'No vibe set'}
          </p>
          <Link
            href="/resources/good-vibes"
            className="text-sm text-purple-500 dark:text-purple-400 hover:text-purple-600 dark:hover:text-purple-300 transition-colors duration-300"
          >
            Change your vibe →
          </Link>
        </div>
      </motion.div>
    </div>
  );
} 