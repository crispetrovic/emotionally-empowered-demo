import React from 'react';
import { format, parseISO } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { HeartIcon } from '@/components/ui/HeartIcon';
import { motion } from 'framer-motion';

interface Entry {
  id: string;
  emotion: string;
  description: string;
  location: string;
  timestamp: string;
  isFavorite?: boolean;
  action?: string;
}

interface EntryCardMobileProps {
  entry: Entry;
  userTimezone: string | null;
  onFavoriteToggle: (entryId: string) => Promise<void>;
  onViewDetails: (entry: Entry | any) => void;
  emotions: Array<{ name: string; displayName: string; color: string }>;
}

export default function EntryCardMobile({ 
  entry, 
  userTimezone, 
  onFavoriteToggle, 
  onViewDetails,
  emotions 
}: EntryCardMobileProps) {
  const formatTime = (timestamp: string) => {
    if (userTimezone) {
      return formatInTimeZone(parseISO(timestamp), userTimezone, 'h:mm a');
    }
    return format(parseISO(timestamp), 'h:mm a');
  };

  const emotion = emotions.find(e => e.name === entry.emotion?.toUpperCase());

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 theme-transition"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <span 
            data-testid={`mobile-emotion-tag-${entry.emotion?.toUpperCase()}`}
            className="px-3 py-1 rounded-full text-sm font-medium text-white"
            style={{ backgroundColor: emotion?.color }}
          >
            {emotion?.displayName || entry.emotion}
          </span>
        </div>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {formatTime(entry.timestamp)}
        </span>
      </div>
      
      <div className="flex items-center text-sm text-gray-600 dark:text-gray-300 mb-2">
        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        {entry.location}
      </div>
      
      <div 
        data-testid={`mobile-description-${entry.id}`}
        className="text-sm text-gray-700 dark:text-gray-200 line-clamp-2 mb-3"
      >
        {entry.description}
      </div>
      
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100 dark:border-gray-700">
        <button 
          onClick={() => onViewDetails(entry)}
          data-testid={`mobile-action-${entry.action}`}
          className="text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 flex items-center"
        >
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          View Details
        </button>
        <button
          data-testid={`mobile-favorite-button-${entry.id}`}
          onClick={() => onFavoriteToggle(entry.id)}
          className="text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300"
        >
          <HeartIcon
            className={`w-5 h-5 ${entry.isFavorite ? 'fill-current' : 'stroke-2'}`}
            filled={entry.isFavorite}
          />
        </button>
      </div>
    </motion.div>
  );
} 