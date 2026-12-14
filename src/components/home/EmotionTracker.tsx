'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

const emotions = [
  { id: 'happy', label: '😊 Happy', color: 'bg-yellow-100 text-yellow-800' },
  { id: 'calm', label: '😌 Calm', color: 'bg-blue-100 text-blue-800' },
  { id: 'energetic', label: '⚡ Energetic', color: 'bg-purple-100 text-purple-800' },
  { id: 'anxious', label: '😰 Anxious', color: 'bg-red-100 text-red-800' },
  { id: 'sad', label: '😢 Sad', color: 'bg-gray-100 text-gray-800' },
  { id: 'grateful', label: '🙏 Grateful', color: 'bg-green-100 text-green-800' },
];

export default function EmotionTracker() {
  const { user } = useAuth();
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);

  const handleEmotionSelect = (emotionId: string) => {
    setSelectedEmotion(emotionId);
    // TODO: Save emotion to user's journal
  };

  return (
    <div className="bg-white rounded-lg p-6 shadow-sm">
      <h2 className="text-xl font-semibold mb-4">How are you feeling?</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {emotions.map((emotion) => (
          <button
            key={emotion.id}
            onClick={() => handleEmotionSelect(emotion.id)}
            className={`${emotion.color} p-4 rounded-lg text-center transition-all
              ${selectedEmotion === emotion.id ? 'ring-2 ring-offset-2 ring-purple-500' : 'hover:ring-2 hover:ring-offset-2 hover:ring-purple-200'}`}
          >
            <span className="block text-2xl mb-2">{emotion.label.split(' ')[0]}</span>
            <span className="text-sm font-medium">{emotion.label.split(' ')[1]}</span>
          </button>
        ))}
      </div>
    </div>
  );
} 