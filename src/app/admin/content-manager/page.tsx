'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface LessonData {
  id: number;
  title: string;
  description: string;
  content: string;
  challenge: string;
  showChallengeTimer: boolean;
}

interface CollectionData {
  collectionId: string;
  documentCount: number;
  sampleDocument: any;
}

export default function ContentManagerPage() {
  const router = useRouter();
  const { user, loading: authLoading, isAdmin } = useAuth();
  const [selectedLessonId, setSelectedLessonId] = useState('1');
  const [lessonData, setLessonData] = useState<LessonData | null>(null);
  const [lessons, setLessons] = useState<LessonData[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedLessons, setSelectedLessons] = useState<string[]>([]);

  const fetchLessons = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const token = await user.getIdToken();
      const response = await fetch('/api/admin/lessons', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch lessons');
      }

      const data = await response.json();
      setLessons(data.lessons);
      
      // Set initial lesson data
      if (data.lessons.length > 0) {
        const firstLesson = data.lessons.find((l: LessonData) => l.id === parseInt(selectedLessonId));
        if (firstLesson) {
          setLessonData(firstLesson);
        }
      }
    } catch (error) {
      console.error('Error fetching lessons:', error);
      setError('Failed to load lessons');
    } finally {
      setLoading(false);
    }
  };

  // Fetch lessons data on mount
  useEffect(() => {
    if (user && !authLoading) {
      fetchLessons();
    }
  }, [user, authLoading, selectedLessonId]);

  // Handle lesson selection
  const handleLessonChange = async (lessonId: string) => {
    setSelectedLessonId(lessonId);
    const selectedLesson = lessons.find(l => l.id === parseInt(lessonId));
    if (selectedLesson) {
      setLessonData(selectedLesson);
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !lessonData) return;

    try {
      setSaving(true);
      setError(null);
      console.log('Saving lesson data:', lessonData);

      const token = await user.getIdToken();
      const response = await fetch('/api/admin/update-lesson-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(lessonData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update lesson content');
      }

      // Fetch fresh data to ensure we have the latest
      await fetchLessons();
      
      setSuccessMessage('Lesson content updated successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
      
      console.log('Lesson updated successfully');
    } catch (error) {
      console.error('Error updating lesson:', error);
      setError(error instanceof Error ? error.message : 'Failed to update lesson content');
      setTimeout(() => setError(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  // Handle input changes
  const handleInputChange = (field: keyof LessonData, value: string | boolean) => {
    setLessonData((prev: LessonData | null) => {
      if (!prev) return prev;
      return {
        ...prev,
        [field]: value
      };
    });
  };

  const toggleLesson = (lessonId: string) => {
    setSelectedLessons((prev: string[]) => {
      if (prev.includes(lessonId)) {
        return prev.filter(id => id !== lessonId);
      }
      return [...prev, lessonId];
    });
  };

  const handleDeleteLessons = async (lessonIds: string[]) => {
    try {
      setLoading(true);
      // Add your delete logic here
      setSuccessMessage('Lessons deleted successfully');
    } catch (err) {
      setError('Failed to delete lessons');
    } finally {
      setLoading(false);
    }
  };

  const initializeLessons = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = await user?.getIdToken();
      
      const response = await fetch('/api/admin/initialize-lessons', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to initialize lessons');
      }

      setSuccessMessage('Lessons initialized successfully');
      
      // Fetch updated lesson data
      await fetchLessons();
      
    } catch (err) {
      console.error('Error initializing lessons:', err);
      setError('Failed to initialize lessons');
    } finally {
      setLoading(false);
    }
  };

  const checkCollections = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = await user?.getIdToken();
      
      const response = await fetch('/api/admin/check-collections', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to check collections');
      }

      const data = await response.json();
      console.log('Collections:', data.collections);
      setSuccessMessage(`Found collections: ${data.collections.map((c: CollectionData) => c.collectionId).join(', ')}`);
    } catch (err) {
      console.error('Error checking collections:', err);
      setError('Failed to check collections');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    router.push('/login');
    return null;
  }

  if (authLoading || loading) {
    return (
      <Layout title="Loading...">
        <div className="flex justify-center items-center min-h-[60vh]">
          <LoadingSpinner size="lg" />
        </div>
      </Layout>
    );
  }

  if (user && !isAdmin) {
    router.push('/home');
    return null;
  }

  return (
    <Layout title="Admin: Lesson Content Manager">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-700">{successMessage}</p>
          </div>
        )}

        <div className="flex gap-4 mb-8">
          <Button 
            onClick={initializeLessons}
            disabled={loading}
          >
            {loading ? 'Initializing...' : 'Initialize Lessons'}
          </Button>
          <Button 
            onClick={checkCollections}
            disabled={loading}
          >
            Check Collections
          </Button>
        </div>

        <div className="mb-6">
          <label htmlFor="lessonSelect" className="block text-sm font-medium text-gray-700 mb-2">
            Select Lesson
          </label>
          <select
            id="lessonSelect"
            value={selectedLessonId}
            onChange={(e) => handleLessonChange(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md"
          >
            {lessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.title}
              </option>
            ))}
          </select>
        </div>

        {lessonData && (
          <form onSubmit={handleSubmit} className="space-y-6" data-testid="lesson-form">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Lesson Title
              </label>
              <input
                type="text"
                id="title"
                value={lessonData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <input
                type="text"
                id="description"
                value={lessonData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
                Lesson Content
              </label>
              <textarea
                id="content"
                value={lessonData.content}
                onChange={(e) => handleInputChange('content', e.target.value)}
                rows={10}
                className="w-full p-2 border border-gray-300 rounded-md font-mono text-sm"
              />
            </div>

            <div>
              <label htmlFor="challenge" className="block text-sm font-medium text-gray-700 mb-2">
                Challenge Content
              </label>
              <textarea
                id="challenge"
                value={lessonData.challenge}
                onChange={(e) => handleInputChange('challenge', e.target.value)}
                rows={6}
                className="w-full p-2 border border-gray-300 rounded-md font-mono text-sm"
              />
            </div>

            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={lessonData.showChallengeTimer}
                  onChange={(e) => handleInputChange('showChallengeTimer', e.target.checked)}
                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-700">Show Challenge Timer</span>
              </label>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={saving}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        )}

        <div className="mt-6">
          <Button onClick={() => handleDeleteLessons(selectedLessons)}>
            Delete Selected
          </Button>
        </div>
      </div>
    </Layout>
  );
} 