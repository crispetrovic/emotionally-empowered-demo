import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { FaMedal } from 'react-icons/fa';
import { ComponentType } from 'react';

interface BadgeProps {
  title: string;
  isCompleted: boolean;
  completionDate?: string;
}

interface LessonCompletion {
  lessonId: string;
  completedAt: string;
}

const MedalIcon = FaMedal as ComponentType<{ className?: string }>;

const Badge = ({ title, isCompleted, completionDate }: BadgeProps) => (
  <div className="flex flex-col items-center">
    <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-2 theme-transition ${
      isCompleted 
        ? 'bg-purple-600 dark:bg-purple-500 text-white' 
        : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-2 border-dashed border-gray-300 dark:border-gray-700'
    }`}>
      <MedalIcon className="w-8 h-8" />
    </div>
    <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-1">{title}</h3>
    <p className="text-xs text-gray-600 dark:text-gray-400">
      {isCompleted ? completionDate : 'Coming Soon'}
    </p>
  </div>
);

export default function Badges() {
  const { user } = useAuth();
  const [completedLessons, setCompletedLessons] = useState<LessonCompletion[]>([]);
  const [isLessonsCompleted, setIsLessonsCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [completionDate, setCompletionDate] = useState<string>('');

  // Fetch lesson completion data
  useEffect(() => {
    const fetchCompletionData = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const token = await user.getIdToken();
        
        // Fetch lesson completion data
        const response = await fetch('/api/lessons/completion', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          
          // Get completion data from the unified format
          let completions: LessonCompletion[] = [];
          if (data.completions && Array.isArray(data.completions)) {
            completions = data.completions;
          }
          
          setCompletedLessons(completions);
          
          // Check if all 5 lessons are completed
          const allLessonsCompleted = checkAllLessonsCompleted(completions);
          setIsLessonsCompleted(allLessonsCompleted);
          
          // Set completion date based on the latest lesson completion
          if (allLessonsCompleted) {
            setCompletionDate(getLatestCompletionDate(completions));
          }
        }
      } catch (error) {
        console.error('Error fetching lesson completion data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCompletionData();
  }, [user]);

  // Function to check if all 5 lessons are completed
  const checkAllLessonsCompleted = (completions: LessonCompletion[]): boolean => {
    // Check if we have completions for lessons 1-5
    const requiredLessons = ['1', '2', '3', '4', '5'];
    
    return requiredLessons.every(lessonId => 
      completions.some(completion => completion.lessonId === lessonId)
    );
  };

  // Function to get the latest completion date from the completed lessons
  const getLatestCompletionDate = (completions: LessonCompletion[]): string => {
    if (completions.length === 0) return new Date().toLocaleDateString();
    
    // Find the latest completion date
    const latestCompletion = completions.reduce((latest, current) => {
      const latestDate = latest ? new Date(latest.completedAt) : new Date(0);
      const currentDate = new Date(current.completedAt);
      return currentDate > latestDate ? current : latest;
    }, null as LessonCompletion | null);
    
    if (!latestCompletion) return new Date().toLocaleDateString();
    
    // Format the date
    try {
      return new Date(latestCompletion.completedAt).toLocaleDateString();
    } catch (error) {
      console.error('Error formatting date:', error);
      return new Date().toLocaleDateString();
    }
  };

  return (
    <div className="bg-white/50 dark:bg-dark-card backdrop-blur-sm rounded-lg p-6 shadow-sm dark:shadow-md theme-transition">
      <h2 className="text-xl font-semibold mb-4 dark:text-white">Badges</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8">
        <div className="text-center">
          <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center theme-transition ${
            isLessonsCompleted 
              ? 'bg-purple-600 dark:bg-purple-500 text-white' 
              : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-2 border-dashed border-gray-300 dark:border-gray-700'
          }`}>
            <MedalIcon className="w-8 h-8" />
          </div>
          <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">Complete Lessons</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {isLessonsCompleted ? completionDate : 'Complete all 5 lessons'}
          </p>
        </div>
        
        <div className="text-center">
          <div className="w-16 h-16 mx-auto bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-full flex items-center justify-center theme-transition">
            <MedalIcon className="w-8 h-8" />
          </div>
          <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">Badge 2</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Coming Soon</p>
        </div>
        
        <div className="text-center">
          <div className="w-16 h-16 mx-auto bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-full flex items-center justify-center theme-transition">
            <MedalIcon className="w-8 h-8" />
          </div>
          <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">Badge 3</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Coming Soon</p>
        </div>
      </div>
    </div>
  );
} 