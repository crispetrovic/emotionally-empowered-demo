'use client';

import { useState, useRef, useEffect } from 'react';
import { useEmotions } from '@/hooks/useEmotions';
import { FaChevronDown, FaCheck } from 'react-icons/fa';
import { ComponentType } from 'react';

interface EmotionFilterProps {
  selectedEmotions: string[];
  onEmotionsChange: (emotions: string[]) => void;
}

const ChevronIcon = FaChevronDown as ComponentType<{ className?: string }>;
const CheckIcon = FaCheck as ComponentType<{ className?: string }>;

export default function EmotionFilter({ selectedEmotions, onEmotionsChange }: EmotionFilterProps) {
  const { emotions } = useEmotions();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedEmotionsDisplay = selectedEmotions.length === 0
    ? 'All Emotions'
    : selectedEmotions.length === 1
      ? emotions.find(e => e.name === selectedEmotions[0])?.displayName
      : `${selectedEmotions.length} emotions selected`;

  const handleEmotionToggle = (emotionName: string) => {
    if (selectedEmotions.includes(emotionName)) {
      onEmotionsChange(selectedEmotions.filter(e => e !== emotionName));
    } else {
      onEmotionsChange([...selectedEmotions, emotionName]);
    }
  };

  return (
    <div className="relative" ref={dropdownRef} role="group" aria-label="Emotion filter">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full md:w-64 px-4 py-2 text-left bg-white dark:bg-dark-card border dark:border-gray-700 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors theme-transition"
      >
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-700 dark:text-gray-300 theme-transition">{selectedEmotionsDisplay}</span>
          <ChevronIcon className={`w-4 h-4 text-gray-400 dark:text-gray-500 transition-transform ${isOpen ? 'transform rotate-180' : ''} theme-transition`} />
        </div>
      </button>

      {isOpen && (
        <div className="absolute z-10 w-full md:w-64 mt-1 bg-white dark:bg-dark-card border dark:border-gray-700 rounded-lg shadow-lg theme-transition">
          <div className="py-1">
            <button
              onClick={() => {
                onEmotionsChange([]);
                setIsOpen(false);
              }}
              className="w-full px-4 py-2 text-sm text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between theme-transition"
            >
              <span>All Emotions</span>
              {selectedEmotions.length === 0 && <CheckIcon className="w-4 h-4 text-purple-600 dark:text-purple-400 theme-transition" />}
            </button>
            {emotions.map((emotion) => (
              <button
                key={emotion.name}
                onClick={() => handleEmotionToggle(emotion.name)}
                className="w-full px-4 py-2 text-sm text-left text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center justify-between theme-transition"
              >
                <span>{emotion.displayName}</span>
                {selectedEmotions.includes(emotion.name) && <CheckIcon className="w-4 h-4 text-purple-600 dark:text-purple-400 theme-transition" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
} 