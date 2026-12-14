import React, { useEffect, useState } from 'react';
import { format, subDays, parseISO } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { getEntryDateInTimezone, getDateInTimezone } from '@/lib/date-utils';
import { useAuth } from '@/context/AuthContext';

interface CompletionCirclesProps {
  completions: Array<{
    completedAt: string;
  }>;
  lessonId?: number;
  entriesByDate?: Record<string, number>;
  userTimezone: string | null;
}

interface Entry {
  id: string;
  userId: string;
  timestamp: string;
  date: string;
}

const CompletionCircles: React.FC<CompletionCirclesProps> = ({ 
  completions,
  lessonId = 1,
  entriesByDate: propEntriesByDate,
  userTimezone
}) => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [entriesByDate, setEntriesByDate] = useState<Record<string, number>>({});

  // Use propEntriesByDate if provided
  const effectiveEntriesByDate = propEntriesByDate || entriesByDate;

  // Only fetch entries if propEntriesByDate is NOT provided
  useEffect(() => {
    if (propEntriesByDate) return; // Do not fetch if prop is present
    if (lessonId === 4 && user) {
      setLoading(true);
      fetch('/api/entries')
        .then(res => res.json())
        .then(data => {
          if (!Array.isArray(data)) {
            console.error('Expected array from /api/entries, got:', data);
            return;
          }
          setEntries(data);
          
          // Group entries by date and count them
          const entryCounts: Record<string, number> = {};
          data.forEach((entry: Entry) => {
            // [2025-06-11] Use timezone-aware date extraction for consistent date grouping
            const dateStr = getEntryDateInTimezone(entry, userTimezone);
            
            if (dateStr) {
              entryCounts[dateStr] = (entryCounts[dateStr] || 0) + 1;
            }
          });
          
          setEntriesByDate(entryCounts);
          console.log('Entries by date:', entryCounts, 'Total unique dates:', Object.keys(entryCounts).length);
        })
        .catch(err => console.error('Error fetching entries:', err))
        .finally(() => setLoading(false));
    }
  }, [lessonId, user, propEntriesByDate]);

  useEffect(() => {
    if (propEntriesByDate) return; // Do not fetch if prop is present
    if (lessonId === 5 && user) {
      setLoading(true);
      fetch('/api/entries')
        .then(res => res.json())
        .then(data => {
          if (!Array.isArray(data)) {
            console.error('Expected array from /api/entries, got:', data);
            return;
          }
          setEntries(data);
          
          // Group entries by date and count them
          const entryCounts: Record<string, number> = {};
          data.forEach((entry: Entry) => {
            // [2025-06-11] Use timezone-aware date extraction for consistent date grouping
            const dateStr = getEntryDateInTimezone(entry, userTimezone);
            
            if (dateStr) {
              entryCounts[dateStr] = (entryCounts[dateStr] || 0) + 1;
            }
          });
          
          setEntriesByDate(entryCounts);
          console.log('Entries by date for lesson 5:', entryCounts, 'Total unique dates:', Object.keys(entryCounts).length);
        })
        .catch(err => console.error('Error fetching entries for lesson 5:', err))
        .finally(() => setLoading(false));
    }
  }, [lessonId, user, propEntriesByDate]);

  useEffect(() => {
    if (propEntriesByDate) return; // Do not fetch if prop is present
    if (lessonId === 5 && user && process.env.NODE_ENV === 'test') {
      setLoading(true);
      fetch('/api/entries')
        .then(res => res.json())
        .then(data => {
          if (!Array.isArray(data)) {
            console.error('Expected array from /api/entries, got:', data);
            return;
          }
          setEntries(data);
          
          // Group entries by date and count them
          const entryCounts: Record<string, number> = {};
          data.forEach((entry: Entry) => {
            // [2025-06-11] Use timezone-aware date extraction for consistent date grouping
            const dateStr = getEntryDateInTimezone(entry, userTimezone);
            
            if (dateStr) {
              entryCounts[dateStr] = (entryCounts[dateStr] || 0) + 1;
            }
          });
          
          setEntriesByDate(entryCounts);
          console.log('Entries by date for lesson 5 (testing):', entryCounts, 'Total unique dates:', Object.keys(entryCounts).length);
        })
        .catch(err => console.error('Error fetching entries for lesson 5 (testing):', err))
        .finally(() => setLoading(false));
    }
  }, [lessonId, user, propEntriesByDate]);

  // Get unique completion dates
  const uniqueCompletionDates = new Set(
    completions
      .filter(completion => typeof completion.completedAt === 'string')
      .map(completion => getDateInTimezone(completion.completedAt, userTimezone))
  );

  // Get the last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(new Date(), i);
    const dateStr = format(date, 'yyyy-MM-dd');
    
    // For lesson 4 and 5, check if there are entries on this date
    if (lessonId === 4 || lessonId === 5) {
      const entryCount = effectiveEntriesByDate[dateStr] || 0;
      const isCompleted = entryCount > 0;
      console.log(`Day ${dateStr}: has ${entryCount} entries, isCompleted: ${isCompleted}`);
      return {
        date,
        isCompleted,
        dateStr,
        entryCount
      };
    }
    
    // For other lessons, check if this date is in completions
    const isCompleted = uniqueCompletionDates.has(dateStr);
    return {
      date,
      isCompleted,
      dateStr,
      entryCount: 0
    };
  }).reverse();

  // For lessons 4 and 5, also look for all historical completions which might not be in the last 7 days
  let completedDates: Array<{ date: Date, isCompleted: boolean, dateStr: string, entryCount: number }> = [];
  
  if (lessonId === 4 || lessonId === 5) {
    // Get all dates with entries and add them if they're not already in last7Days
    const allEntryDates = Object.keys(effectiveEntriesByDate);
    
    // Add all historical dates with entries that aren't in the last 7 days
    const last7DateStrs = new Set(last7Days.map(d => d.dateStr));
    
    // Add any completed dates not in the last 7 days
    allEntryDates.forEach(dateStr => {
      if (!last7DateStrs.has(dateStr)) {
        try {
          const parsedDate = parseISO(dateStr);
          completedDates.push({
            date: parsedDate,
            isCompleted: true,
            dateStr,
            entryCount: effectiveEntriesByDate[dateStr]
          });
        } catch (e) {
          console.error('Error parsing date:', dateStr, e);
        }
      }
    });
  } else {
    // For other lessons, use completion records
    const last7DateStrs = new Set(last7Days.map(d => d.dateStr));
    // Add any dates from completions not already shown
    completions.forEach(completion => {
      if (typeof completion.completedAt === 'string') {
        const dateStr = getDateInTimezone(completion.completedAt, userTimezone);
        if (!last7DateStrs.has(dateStr)) {
          try {
            const parsedDate = parseISO(dateStr);
            completedDates.push({
              date: parsedDate,
              isCompleted: true,
              dateStr,
              entryCount: 0
            });
          } catch (e) {
            console.error('Error parsing date:', dateStr, e);
          }
        }
      }
    });
  }
  
  // Sort completedDates by date (newest first)
  completedDates.sort((a, b) => b.date.getTime() - a.date.getTime());
  
  // Count how many days show as completed
  const completedDaysCount = [...last7Days, ...completedDates].filter(day => day.isCompleted).length;

  // Log completion status for debugging
  console.log('CompletionCircles status:', {
    lessonId,
    totalCompletions: completions.length,
    uniqueDates: uniqueCompletionDates.size,
    entriesCount: Object.keys(effectiveEntriesByDate).length,
    completedDaysShown: completedDaysCount,
    last7Days: last7Days.map(day => ({
      date: day.dateStr,
      isCompleted: day.isCompleted,
      entryCount: day.entryCount
    }))
  });

  // For lessons 1, 2, 4, and 5, show exactly 7 circles, filled for each unique completed day, empty for the rest
  if (lessonId === 1 || lessonId === 2 || lessonId === 4 || lessonId === 5) {
    // For lessons 1 & 2: use unique completion dates from completions
    // For lessons 4 & 5: use unique entry dates from entriesByDate
    let uniqueDates: string[] = [];
    if (lessonId === 1 || lessonId === 2) {
      uniqueDates = Array.from(
        new Set(completions
          .filter(c => typeof c.completedAt === 'string')
          .map(c => getDateInTimezone(c.completedAt, userTimezone))
        )
      ).slice(0, 7);
    } else {
      uniqueDates = Object.keys(effectiveEntriesByDate).sort().slice(0, 7);
    }
    // Build 7 slots
    const circles = Array.from({ length: 7 }).map((_, i) => {
      const dateStr = uniqueDates[i];
      const isCompleted = Boolean(dateStr);
      return {
        isCompleted,
        dateStr: isCompleted ? dateStr : undefined
      };
    });
    return (
      <div className="flex justify-center gap-4 mt-6">
        {circles.map((circle, idx) => (
          <div key={`circle-${idx}`} className="flex flex-col items-center">
            <div
              className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors ${
                circle.isCompleted
                  ? 'bg-green-400 border-green-600'
                  : 'bg-gray-100 border-gray-300'
              }`}
            >
              {circle.isCompleted && (
                <span className="text-white font-bold">✓</span>
              )}
            </div>
            {circle.isCompleted && (
              <span className="text-xs text-gray-500 mt-1">
                {circle.dateStr && (() => {
                  try {
                    if (userTimezone) {
                      return formatInTimeZone(parseISO(circle.dateStr), userTimezone, 'MMM d');
                    }
                    return new Date(circle.dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                  } catch (e) {
                    return new Date(circle.dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                  }
                })()}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex justify-center gap-4 mt-6">
      {/* First show recent days */}
      {last7Days.map((day, index) => (
        <div
          key={`recent-${day.dateStr}-${index}`}
          className="flex flex-col items-center"
        >
          <div
            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors ${
              day.isCompleted
                ? 'bg-green-500 dark:bg-green-600 border-green-600 dark:border-green-700 text-white'
                : 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 theme-transition'
            }`}
          >
            {(lessonId === 4 || lessonId === 5) && day.entryCount > 1 && (
              <span className="text-xs font-bold">+{day.entryCount}</span>
            )}
          </div>
          {day.isCompleted && (
            <div className="text-xs text-gray-600 dark:text-gray-400 mt-1 theme-transition">
              {userTimezone ? formatInTimeZone(day.date, userTimezone, 'MMM d') : format(day.date, 'MMM d')}
            </div>
          )}
        </div>
      ))}
      
      {/* Then show older completed dates */}
      {completedDates.slice(0, 7 - last7Days.filter(d => d.isCompleted).length).map((day, index) => (
        <div
          key={`old-${day.dateStr}-${index}`}
          className="flex flex-col items-center"
        >
          <div
            className="w-8 h-8 rounded-full border-2 flex items-center justify-center bg-green-500 dark:bg-green-600 border-green-600 dark:border-green-700 text-white"
          >
            {(lessonId === 4 || lessonId === 5) && day.entryCount > 1 && (
              <span className="text-xs font-bold">+{day.entryCount}</span>
            )}
          </div>
          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1 theme-transition">
            {userTimezone ? formatInTimeZone(day.date, userTimezone, 'MMM d') : format(day.date, 'MMM d')}
          </div>
        </div>
      ))}
    </div>
  );
};

export default CompletionCircles; 