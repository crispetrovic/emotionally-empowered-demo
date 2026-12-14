'use client';

import { useEntries } from '@/context/EntriesContext';
import { useEmotions } from '@/hooks/useEmotions';
import { format, subDays, isSameDay, parseISO } from 'date-fns';
import { Tooltip } from 'react-tooltip';

export default function EmotionTrend() {
  const { entries } = useEntries();
  const { emotions } = useEmotions();
  const daysToShow = 5;

  // Get the last 5 days of entries
  const recentEmotions = Array.from({ length: daysToShow }).map((_, index) => {
    const date = subDays(new Date(), index);
    const dayEntries = entries
      .filter(e => isSameDay(parseISO(e.timestamp), date))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    return {
      date,
      entries: dayEntries,
      primaryEmotion: dayEntries[0]?.emotion || null,
      count: dayEntries.length
    };
  }).reverse(); // Show oldest to newest

  // Get emotion color mapping
  const emotionColors = emotions.reduce((acc, emotion) => {
    const baseColor = emotion.color || 'purple';
    acc[emotion.name] = {
      bg: `bg-${baseColor}-100`,
      border: `border-${baseColor}-500`,
      text: `text-${baseColor}-700`
    };
    return acc;
  }, {} as Record<string, { bg: string; border: string; text: string }>);

  const getTooltipContent = (day: typeof recentEmotions[0]): string => {
    if (day.count === 0) return `No entries on ${format(day.date, 'MMM d')}`;
    
    const dateStr = format(day.date, 'MMM d');
    const emotionsStr = day.entries.map(entry => entry.emotion).join(', ');
    const countStr = `${day.count} ${day.count === 1 ? 'entry' : 'entries'}`;
    
    return `${dateStr}\n${emotionsStr}\n${countStr}`;
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        {recentEmotions.map((day, i) => (
          <div key={i} className="relative">
            <div
              data-tooltip-id={`emotion-${i}`}
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                day.primaryEmotion
                  ? `${emotionColors[day.primaryEmotion]?.bg || 'bg-purple-100'} ${
                      emotionColors[day.primaryEmotion]?.border || 'border-purple-500'
                    }`
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              {day.count > 1 && (
                <span className="text-[10px] font-medium text-gray-600">
                  {day.count}
                </span>
              )}
            </div>
            <Tooltip
              id={`emotion-${i}`}
              place="top"
              content={getTooltipContent(day)}
              className="max-w-xs whitespace-pre-line text-sm"
            />
          </div>
        ))}
      </div>
      {recentEmotions.some(day => day.count > 0) && (
        <div className="text-sm text-gray-600">
          {recentEmotions.reduce((sum, day) => sum + day.count, 0)} entries in the last 5 days
        </div>
      )}
    </div>
  );
} 