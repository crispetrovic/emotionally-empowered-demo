import { useState, useEffect } from 'react';
import Layout from '@/components/layout/Layout';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import logger from '@/utils/logger';

export default function Lesson4Debug() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [debugData, setDebugData] = useState<any>(null);
  const [fixResult, setFixResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDebugData = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      
      try {
        const token = await user.getIdToken();
        const response = await fetch('/api/debug-lesson4', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setDebugData(data);
        } else {
          setError('Failed to fetch debug data');
        }
      } catch (error) {
        logger.error('Error fetching debug data', error as Error, undefined, user?.uid, '/pages/lesson4-debug.tsx');
        setError('An error occurred while fetching debug data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchDebugData();
  }, [user]);

  const handleFixLesson4 = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch('/api/fix-lesson4-completion', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      setFixResult(data);
      
      // Refresh debug data after fix is applied
      const debugResponse = await fetch('/api/debug-lesson4', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (debugResponse.ok) {
        const debugData = await debugResponse.json();
        setDebugData(debugData);
      }
    } catch (error) {
      logger.error('Error fixing lesson 4 completion', error as Error, undefined, user?.uid, '/pages/lesson4-debug.tsx');
      setError('An error occurred while fixing lesson 4 completion');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Lesson 4 Debug" showBack={true} showNavigation={false}>
        <div className="flex justify-center items-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="Lesson 4 Debug" showBack={true} showNavigation={false}>
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-4">
          {error}
        </div>
        <Button onClick={() => window.location.reload()}>
          Try Again
        </Button>
      </Layout>
    );
  }

  return (
    <Layout title="Lesson 4 Debug" showBack={true} showNavigation={false}>
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Lesson 4 Completion Debug</h2>
        <p className="text-gray-600 mb-4">
          This page helps diagnose and fix lesson 4 completion issues.
        </p>
        
        {debugData && (
          <div className="bg-gray-50 rounded-lg p-4 mb-4 border border-gray-200">
            <h3 className="font-medium mb-2">Current Status:</h3>
            <div className="mb-2">
              <span className="font-medium">Unique Entry Dates:</span> {debugData.uniqueEntryDatesCount}/7 required
            </div>
            
            {debugData.uniqueEntryDatesCount >= 7 && (
              <div className="mb-2 text-green-600">
                ✅ You have enough entries to complete Lesson 4
              </div>
            )}
            
            {debugData.wouldCreateLesson4Completion ? (
              <div className="mb-2 text-green-600">
                ✅ Lesson 4 completion should be created
              </div>
            ) : (
              <div className="mb-2 text-yellow-600">
                ⚠️ Not enough entries to create Lesson 4 completion
              </div>
            )}
            
            {debugData.completions && debugData.completions.some((c: any) => c.lessonId === '4' || c.lessonId === 4) ? (
              <div className="mb-2 text-green-600">
                ✅ Lesson 4 completion already exists in the database
              </div>
            ) : (
              <div className="mb-2 text-red-600">
                ❌ No Lesson 4 completion record in the database
              </div>
            )}
          </div>
        )}
        
        {fixResult && (
          <div className={`rounded-lg p-4 mb-4 border ${fixResult.success ? 'bg-green-50 border-green-200 text-green-700' : 'bg-yellow-50 border-yellow-200 text-yellow-700'}`}>
            <h3 className="font-medium mb-2">Fix Result:</h3>
            <div>{fixResult.message}</div>
          </div>
        )}
        
        <div className="mt-4">
          <Button 
            onClick={handleFixLesson4}
            className="bg-purple-600 hover:bg-purple-700 text-white mr-2"
            disabled={loading}
          >
            {loading ? <LoadingSpinner size="sm" /> : 'Fix Lesson 4 Completion'}
          </Button>
          
          <Button 
            onClick={() => window.location.reload()}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800"
            disabled={loading}
          >
            Refresh Data
          </Button>
        </div>
      </div>
      
      <div className="mt-6">
        <a href="/lessons" className="text-purple-600 font-medium">
          ← Back to Lessons
        </a>
      </div>
    </Layout>
  );
} 