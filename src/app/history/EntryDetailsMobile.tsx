import React from 'react';
import { format, parseISO } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { HeartIcon } from '@/components/ui/HeartIcon';
import { motion, AnimatePresence } from 'framer-motion';

interface Entry {
  id: string;
  emotion: string;
  description: string;
  location: string;
  timestamp: string;
  isFavorite?: boolean;
  action?: string;
}

export interface EntryDetailsMobileProps {
  entry: Entry | any | null;
  userTimezone: string | null;
  isOpen: boolean;
  onClose: () => void;
  onFavoriteToggle: (entryId: string) => Promise<void>;
  emotions: Array<{ name: string; displayName: string; color: string }>;
}

const ACTION_DISPLAY: Record<string, string> = {
  'log': 'Log Entry',
  'empowerment': 'Empowerment Plan',
  'view-empowerment': 'View Empowerment Plans',
  'log-viewing-empowerment': 'View Empowerment Plans',
  'affirmation': 'Positive Affirmation',
  'view-affirmation': 'View Affirmations',
  'log-viewing-affirmation': 'View Positive Affirmations',
  'root-cause': 'Root Cause Analysis',
  'view-root-cause': 'View Root Cause Analyses',
  'log-viewing-root-cause': 'View Root Cause Analyses'
};

export default function EntryDetailsMobile({ 
  entry, 
  userTimezone, 
  isOpen, 
  onClose,
  onFavoriteToggle,
  emotions
}: EntryDetailsMobileProps) {
  if (!entry) return null;

  const formatDateTime = (timestamp: string) => {
    if (userTimezone) {
      return formatInTimeZone(parseISO(timestamp), userTimezone, 'MMM d, yyyy h:mm a');
    }
    return format(parseISO(timestamp), 'MMM d, yyyy h:mm a');
  };

  const emotion = emotions.find(e => e.name === entry.emotion?.toUpperCase());

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed inset-x-0 bottom-0 z-50 bg-white dark:bg-gray-800 rounded-t-xl p-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Entry Details
              </h2>
              <button
                onClick={onClose}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-sm text-gray-500 dark:text-gray-400 block mb-1">Date & Time</label>
                <p className="text-gray-900 dark:text-white">{formatDateTime(entry.timestamp)}</p>
              </div>

              <div>
                <label className="text-sm text-gray-500 dark:text-gray-400 block mb-1">Emotion</label>
                <span 
                  className="inline-flex px-3 py-1 rounded-full text-sm font-medium text-white"
                  style={{ backgroundColor: emotion?.color }}
                >
                  {emotion?.displayName || entry.emotion}
                </span>
              </div>

              <div>
                <label className="text-sm text-gray-500 dark:text-gray-400 block mb-1">Location</label>
                <p className="text-gray-900 dark:text-white">{entry.location}</p>
              </div>

              <div>
                <label className="text-sm text-gray-500 dark:text-gray-400 block mb-1">Description</label>
                <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{entry.description}</p>
              </div>

              {entry.action && (
                <div>
                  <label className="text-sm text-gray-500 dark:text-gray-400 block mb-1">Action Taken</label>
                  <p className="text-gray-900 dark:text-white">{ACTION_DISPLAY[entry.action] || entry.action}</p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-between items-center pt-4 border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-gray-900 dark:hover:text-white"
              >
                Close
              </button>
              <button
                onClick={() => onFavoriteToggle(entry.id)}
                className="text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300"
              >
                <HeartIcon
                  className={`w-6 h-6 ${entry.isFavorite ? 'fill-current' : 'stroke-2'}`}
                  filled={entry.isFavorite}
                />
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
} 