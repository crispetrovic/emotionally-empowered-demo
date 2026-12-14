import React, { useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { HeartIcon } from '@/components/ui/HeartIcon';
import { Dialog } from '@headlessui/react';
import { Entry } from '@/types/entry';
import EntryDetailsMobile, { EntryDetailsMobileProps } from './EntryDetailsMobile';

interface EntryDetailsModalProps {
  entry: Entry | null;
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

export default function EntryDetailsModal({ 
  entry, 
  userTimezone, 
  isOpen, 
  onClose,
  onFavoriteToggle,
  emotions
}: EntryDetailsModalProps) {
  if (!entry) return null;

  // Responsive check for mobile
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const formatDateTime = (timestamp: string) => {
    if (userTimezone) {
      return formatInTimeZone(parseISO(timestamp), userTimezone, 'MMM d, yyyy h:mm a');
    }
    return format(parseISO(timestamp), 'MMM d, yyyy h:mm a');
  };

  if (isMobile) {
    return (
      <EntryDetailsMobile
        entry={entry}
        userTimezone={userTimezone}
        isOpen={isOpen}
        onClose={onClose}
        onFavoriteToggle={onFavoriteToggle}
        emotions={emotions}
      />
    );
  }

  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel className="w-full max-w-md rounded-lg bg-white dark:bg-gray-800 p-6 shadow-xl theme-transition">
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-lg font-medium text-gray-900 dark:text-white">
              Entry Details
            </Dialog.Title>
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

          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-500 dark:text-gray-400">Date & Time</label>
              <p className="text-gray-900 dark:text-white">{formatDateTime(entry.timestamp)}</p>
            </div>

            <div>
              <label className="text-sm text-gray-500 dark:text-gray-400">Emotion</label>
              <p className="text-gray-900 dark:text-white">{entry.emotion}</p>
            </div>

            <div>
              <label className="text-sm text-gray-500 dark:text-gray-400">Location</label>
              <p className="text-gray-900 dark:text-white">{entry.location}</p>
            </div>

            <div>
              <label className="text-sm text-gray-500 dark:text-gray-400">Description</label>
              <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{entry.description}</p>
            </div>

            {entry.action && (
              <div>
                <label className="text-sm text-gray-500 dark:text-gray-400">Action Taken</label>
                <p className="text-gray-900 dark:text-white">{ACTION_DISPLAY[entry.action] || entry.action}</p>
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-gray-900 dark:hover:text-white"
            >
              Close
            </button>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
} 