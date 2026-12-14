import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Entry } from '@/types/entry';
import { useEmotions } from '@/hooks/useEmotions';
import { format } from 'date-fns';
import * as echarts from 'echarts';
import { FaHome, FaBriefcase, FaGraduationCap, FaTree, FaMapMarkerAlt } from 'react-icons/fa';
import ReactDOMServer from 'react-dom/server';
import type { 
  EChartsOption, 
  ECharts,
  ECElementEvent,
  DefaultLabelFormatterCallbackParams,
  SeriesOption
} from 'echarts';
import React from 'react';

interface LocationData {
  total: number;
  emotions: Record<string, number>;
  entries: Record<string, Entry[]>;
  location: string;
}

interface LocationEmotionChartProps {
  entries: Entry[];
}

const VALID_LOCATIONS = ['HOME', 'WORK', 'SCHOOL', 'OUTDOORS', 'OTHER'];

interface TooltipParams {
  value: number;
  name: string;
  seriesName: string;
  color: string;
  dataIndex: number;
}

const LOCATION_SYMBOLS: Record<string, string> = {
  'HOME': '🏠',
  'WORK': '💼',
  'SCHOOL': '🏫',
  'OUTDOORS': '🌳',
  'OTHER': '📍',
  'UNKNOWN': '📍'
};

const LOCATION_NAMES: Record<string, string> = {
  'HOME': 'Home',
  'WORK': 'Work',
  'SCHOOL': 'School',
  'OUTDOORS': 'Outdoors',
  'OTHER': 'Other',
  'UNKNOWN': 'Other'
};

export default function LocationEmotionChart({ entries }: LocationEmotionChartProps) {
  console.log('[LocationEmotionChart] Component rendering, entries:', entries.length);
  
  const { emotions } = useEmotions();
  const [hasError, setHasError] = useState(false);
  
  // Process data into a simple location summary
  const locationData = useMemo(() => {
    try {
      console.log('[LocationEmotionChart] Processing simple location data');
      
      // Create a map to count emotions by location
      const locationMap = new Map<string, {
        total: number;
        emotions: Record<string, number>;
        location: string;
      }>();
      
      // Process each entry
      entries.forEach(entry => {
        // Normalize location
        let location = entry.location?.toUpperCase() || 'UNKNOWN';
        if (!VALID_LOCATIONS.includes(location)) {
          location = 'OTHER';
        }
        
        // Initialize location if needed
        if (!locationMap.has(location)) {
          locationMap.set(location, {
            total: 0,
            emotions: {},
            location
          });
        }
        
        const locData = locationMap.get(location)!;
        locData.total++;
        
        // Track emotion counts
        const emotion = entry.emotion?.toUpperCase();
        if (emotion) {
          locData.emotions[emotion] = (locData.emotions[emotion] || 0) + 1;
        }
      });
      
      // Convert to array and sort by count
      return Array.from(locationMap.entries())
        .map(([key, data]) => ({
          name: LOCATION_NAMES[key] || key,
          symbol: LOCATION_SYMBOLS[key] || '📍',
          key,
          ...data
        }))
        .sort((a, b) => b.total - a.total);
    } catch (err) {
      console.error('[LocationEmotionChart] Error processing data:', err);
      setHasError(true);
      return [];
    }
  }, [entries]);
  
  if (hasError) {
    return (
      <div className="text-center text-red-500 py-8">
        There was an error processing location data.
      </div>
    );
  }
  
  if (!entries.length) {
    return (
      <div className="text-center text-gray-500 py-8">
        No entries available to display location data.
      </div>
    );
  }
  
  return (
    <div className="w-full max-w-md mx-auto">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {locationData.map(location => (
          <div 
            key={location.key}
            className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm"
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">{location.symbol}</span>
              <h3 className="font-medium text-lg">{location.name}</h3>
              <span className="ml-auto text-gray-500 dark:text-gray-400 text-sm">
                {location.total} entries
              </span>
            </div>
            
            <div className="mt-3">
              {Object.entries(location.emotions)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([emotionName, count]) => {
                  const emotion = emotions.find(e => e.name === emotionName);
                  return (
                    <div key={emotionName} className="flex items-center justify-between py-1">
                      <span 
                        className="px-2 py-1 rounded-full text-xs"
                        style={{ 
                          backgroundColor: emotion?.color ? `${emotion.color}20` : '#eee',
                          color: emotion?.color || '#666' 
                        }}
                      >
                        {emotion?.displayName || emotionName}
                      </span>
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {count} ({Math.round((count / location.total) * 100)}%)
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
} 