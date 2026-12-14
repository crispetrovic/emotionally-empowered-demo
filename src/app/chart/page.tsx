'use client';

import { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import LoadingHeart from '@/components/ui/LoadingHeart';
import { useEntries } from '@/context/EntriesContext';
import { useEmotions } from '@/hooks/useEmotions';
import { useAuth } from '@/context/AuthContext';
import SignInPrompt from '@/components/auth/SignInPrompt';
import EmotionHeatmap from '@/components/charts/EmotionHeatmap';
import EmotionRadialChart from '@/components/charts/EmotionRadialChart';
import LocationEmotionChart from '@/components/charts/LocationEmotionChart';
import DateRangeFilter from '@/components/charts/DateRangeFilter';
import { parseISO, isWithinInterval, startOfDay } from 'date-fns';
import { Entry } from '@/types/entry';

interface EmotionData {
  name: string;
  displayName: string;
  count: number;
  color: string;
}

export default function ChartPage() {
  const { fetchChartEntries } = useEntries();
  const { emotions, loading: emotionsLoading, error: emotionsError } = useEmotions();
  const { user, loading: authLoading } = useAuth();
  
  const [emotionData, setEmotionData] = useState<EmotionData[]>([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [filteredEntries, setFilteredEntries] = useState<Entry[]>([]);
  const [resetKey, setResetKey] = useState(0);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [error, setError] = useState<string | null>(emotionsError);
  const [renderStatus, setRenderStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  
  // Fetch chart entries on component mount
  useEffect(() => {
    async function loadChartData() {
      if (!user) return;
      
      try {
        console.log('[ChartPage] Fetching chart entries');
        setIsInitialLoad(true); // Ensure loading state is shown
        setRenderStatus('loading');
        
        // Set a timeout to show error if loading takes too long
        const timeoutId = setTimeout(() => {
          console.log('[ChartPage] Loading timeout reached');
          if (renderStatus === 'loading') {
            setRenderStatus('error');
            setError('Loading timeout - chart data is taking too long to load.');
          }
        }, 15000); // 15 second timeout
        
        const chartEntries = await fetchChartEntries();
        
        // Clear timeout on success
        clearTimeout(timeoutId);
        
        console.log('[ChartPage] Received chart entries:', chartEntries.length);
        
        // Verify we got an array
        if (!Array.isArray(chartEntries)) {
          console.error('[ChartPage] Received non-array response:', chartEntries);
          setError('Invalid data format received from the server');
          setEntries([]);
          setFilteredEntries([]);
          setRenderStatus('error');
          return;
        }
        
        // Check if entries have the expected structure
        if (chartEntries.length > 0) {
          const sampleEntry = chartEntries[0];
          console.log('[ChartPage] Sample entry:', {
            id: sampleEntry.id,
            emotion: sampleEntry.emotion,
            timestamp: sampleEntry.timestamp?.substring(0, 10) || 'missing',
            fields: Object.keys(sampleEntry).join(', ')
          });
          
          if (!sampleEntry.emotion || !sampleEntry.timestamp) {
            console.error('[ChartPage] Entries missing required fields');
            setError('Entries data is missing required fields');
            setEntries([]);
            setFilteredEntries([]);
            setRenderStatus('error');
            return;
          }
        }
        
        setEntries(chartEntries);
        setFilteredEntries(chartEntries); // Initially show all entries
        setError(null);
        setRenderStatus('ready');
      } catch (err) {
        console.error('[ChartPage] Error loading chart data:', err);
        setError('Failed to load chart data. Please try again later.');
        setEntries([]);
        setFilteredEntries([]);
        setRenderStatus('error');
      } finally {
        setIsInitialLoad(false); // Only set initial load to false after first data fetch
      }
    }
    
    if (user && !authLoading) {
      loadChartData();
    }
  }, [user, authLoading, fetchChartEntries, renderStatus]);
  
  const handleDateChange = (startDate: Date | null, endDate: Date | null) => {
    console.log('[ChartPage] Date range changed:', { startDate, endDate });
    setStartDate(startDate);
    setEndDate(endDate);
    
    if (!startDate && !endDate) {
      console.log('[ChartPage] No date filter, showing all entries');
      setFilteredEntries(entries);
      return;
    }

    // Filter entries by date range on the client side
    // This moves the filtering logic from the server to the client
    const filtered = entries.filter(entry => {
      try {
        const entryDate = parseISO(entry.timestamp);
        if (startDate && endDate) {
          return isWithinInterval(entryDate, { 
            start: startOfDay(startDate), 
            end: endDate 
          });
        }
        return true;
      } catch (err) {
        console.error('[ChartPage] Error parsing date for entry:', entry.id, err);
        return false; // Skip entries with invalid dates
      }
    });
    
    console.log('[ChartPage] Filtered entries by date range:', filtered.length);
    setFilteredEntries(filtered);
  };

  const handleReset = useCallback(() => {
    setResetKey(prev => prev + 1);
    setStartDate(null);
    setEndDate(null);
    setFilteredEntries(entries);
  }, [entries]);
  
  // Update emotion data when filtered entries or emotions change
  useEffect(() => {
    console.log('[ChartPage] Starting emotion data calculation effect');
    console.log('[ChartPage] Filtered entries count:', filteredEntries.length);
    console.log('[ChartPage] Emotions count:', emotions.length);
    
    if (!emotions.length || !filteredEntries.length) {
      console.log('[ChartPage] Not enough data to update emotion counts');
      return;
    }

    try {
      // Calculate emotion counts
      console.log('[ChartPage] Calculating emotion counts');
      const emotionCounts: Record<string, number> = {};
      
      filteredEntries.forEach(entry => {
        try {
          const emotion = entry.emotion?.toUpperCase() || 'UNKNOWN'; // Ensure consistent case with fallback
          emotionCounts[emotion] = (emotionCounts[emotion] || 0) + 1;
        } catch (err) {
          console.error('[ChartPage] Error processing entry emotion:', err, entry);
        }
      });
      
      console.log('[ChartPage] Emotion counts calculated:', emotionCounts);
      
      // Map to emotion data with colors from Firebase
      console.log('[ChartPage] Mapping emotion data with colors');
      const data = Object.entries(emotionCounts)
        .map(([name, count]) => {
          const emotion = emotions.find(e => e.name === name);
          if (!emotion) {
            console.warn('[ChartPage] Emotion not found in database:', name);
            return null;
          }
          return {
            name,
            displayName: emotion.displayName,
            count,
            color: emotion.color
          };
        })
        .filter((item): item is EmotionData => item !== null) // Remove null entries
        .sort((a, b) => b.count - a.count); // Sort by count descending
      
      console.log('[ChartPage] Emotion data processing complete, setting state');
      setEmotionData(data);
      setTotalEntries(filteredEntries.length);
      console.log('[ChartPage] State updated successfully');
    } catch (err) {
      console.error('[ChartPage] Critical error in emotion data processing:', err);
    }
  }, [filteredEntries, emotions]);

  // Show loading state only during initial load
  if (authLoading || (isInitialLoad && emotionsLoading)) {
    return (
      <Layout title="Emotion Chart">
        <LoadingHeart />
      </Layout>
    );
  }

  // Only show sign in prompt after we're sure there's no user
  if (!user) {
    return (
      <Layout title="Emotion Chart">
        <SignInPrompt />
      </Layout>
    );
  }
  
  if (error || renderStatus === 'error') {
    return (
      <Layout title="Emotion Chart">
        <Card className="animate-fade-in">
          <div className="text-center py-8 text-red-600">Error: {error || 'Failed to render charts'}</div>
          <div className="text-center mb-4">
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </Card>
      </Layout>
    );
  }
  
  // Show a loading message while data is being loaded but not during filter operations
  if (isInitialLoad || renderStatus === 'loading') {
    return (
      <Layout title="Emotion Chart">
        <div className="bg-white dark:bg-dark-card rounded-lg shadow-sm dark:shadow-md p-6 text-center py-8 theme-transition">
          <p className="text-gray-600 dark:text-gray-300">Loading chart data...</p>
          <LoadingHeart />
        </div>
      </Layout>
    );
  }
  
  console.log('[ChartPage] Rendering chart page');
  console.log('[ChartPage] Filtered entries for charts:', filteredEntries.length);
  
  if (filteredEntries.length === 0) {
    return (
      <Layout title="Emotion Chart">
        <div className="bg-white dark:bg-dark-card rounded-lg shadow-sm dark:shadow-md p-6 text-center py-8 theme-transition">
          <p className="text-gray-600 dark:text-gray-300">No entries available to display charts.</p>
          <p className="text-gray-600 dark:text-gray-300 mt-2">Add some entries to see your emotion patterns.</p>
        </div>
      </Layout>
    );
  }
  
  // Only render the charts once we have both emotions and entries
  try {
    return (
      <Layout title="Emotion Chart">
        <div className="space-y-6 overflow-x-hidden">
          <div className="bg-white dark:bg-dark-card rounded-lg shadow-sm dark:shadow-md theme-transition p-4 sm:p-6 px-2 sm:px-6 w-full max-w-2xl mx-auto">
            <p className="text-gray-600 dark:text-gray-300 text-sm mb-4">
              Select a date range below to filter all charts. This will update both the emotion distribution and time pattern visualizations.
            </p>
            <DateRangeFilter 
              onDateChange={handleDateChange} 
              startDate={startDate}
              endDate={endDate}
              onReset={handleReset}
              resetKey={resetKey} 
            />
          </div>

          <div className="grid gap-6">
            <div
              className="bg-white dark:bg-dark-card p-4 sm:p-6 px-2 sm:px-6 rounded-lg shadow-sm dark:shadow-md theme-transition w-full max-w-2xl mx-auto"
            >
              <h2 className="text-xl font-semibold mb-4 dark:text-white text-center">Emotions Reported</h2>
              <div className="w-full flex justify-center">
                {(() => {
                  try {
                    console.log('[ChartPage] Rendering EmotionRadialChart');
                    return <EmotionRadialChart data={emotionData} totalEntries={totalEntries} />;
                  } catch (error) {
                    console.error('[ChartPage] Error rendering EmotionRadialChart:', error);
                    return <div className="py-8 text-red-500">Error rendering emotion chart.</div>;
                  }
                })()}
              </div>
            </div>

            <div
              className="bg-white dark:bg-dark-card p-4 sm:p-6 px-2 sm:px-6 rounded-lg shadow-sm dark:shadow-md theme-transition w-full max-w-2xl mx-auto"
            >
              <h2 className="text-xl font-semibold mb-4 dark:text-white text-center">Entry Patterns by Time of Day</h2>
              <div className="w-full flex justify-center">
                {(() => {
                  try {
                    console.log('[ChartPage] Rendering EmotionHeatmap');
                    return <EmotionHeatmap entries={filteredEntries} />;
                  } catch (error) {
                    console.error('[ChartPage] Error rendering EmotionHeatmap:', error);
                    return <div className="py-8 text-red-500">Error rendering heatmap chart.</div>;
                  }
                })()}
              </div>
            </div>

            <div
              className="bg-white dark:bg-dark-card p-4 sm:p-6 px-2 sm:px-6 rounded-lg shadow-sm dark:shadow-md theme-transition w-full max-w-2xl mx-auto"
            >
              <h2 className="text-xl font-semibold mb-4 dark:text-white text-center">Emotions by Location</h2>
              <div className="w-full flex justify-center">
                {(() => {
                  try {
                    console.log('[ChartPage] Rendering LocationEmotionChart');
                    return <LocationEmotionChart entries={filteredEntries} />;
                  } catch (error) {
                    console.error('[ChartPage] Error rendering LocationEmotionChart:', error);
                    return <div className="py-8 text-red-500">Error rendering location chart.</div>;
                  }
                })()}
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  } catch (err) {
    console.error('[ChartPage] Critical rendering error:', err);
    setError('Failed to render chart page');
    setRenderStatus('error');
    return (
      <Layout title="Emotion Chart">
        <Card className="animate-fade-in">
          <div className="text-center py-8 text-red-600">
            Critical Error: Failed to render chart page.
          </div>
          <div className="text-center mb-4">
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </Card>
      </Layout>
    );
  }
}
