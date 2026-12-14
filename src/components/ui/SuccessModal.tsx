import { useEffect, useState } from 'react';
import { useWindowSize } from '@/hooks/useWindowSize';

interface SuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
  emotion?: string;
}

export default function SuccessModal({ isOpen, onClose, message, emotion }: SuccessModalProps) {
  const [isVisible, setIsVisible] = useState(false);
  const { width, height } = useWindowSize();
  
  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      // Auto close after 3 seconds
      const timer = setTimeout(() => {
        setIsVisible(false);
        onClose();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  if (!isVisible) return null;

  const getEmotionMessage = () => {
    switch (emotion?.toLowerCase()) {
      case 'happy':
        return 'Keep spreading that joy!';
      case 'grateful':
        return 'Gratitude makes life beautiful!';
      case 'calm':
        return 'Inner peace is a superpower!';
      case 'excited':
        return 'Your enthusiasm is contagious!';
      case 'proud':
        return 'You have every reason to be proud!';
      case 'anxious':
        return 'Remember to breathe - you\'ve got this!';
      case 'sad':
        return 'It\'s okay to feel this way. Tomorrow is a new day.';
      case 'angry':
        return 'Your feelings are valid. Take care of yourself.';
      default:
        return 'Thank you for sharing your feelings!';
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 animate-fade-in">
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-xl max-w-sm mx-4 relative z-10 transform transition-all duration-300 scale-100">
        <div className="text-center">
          <div className="mb-4">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-600 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-8 h-8 text-green-600 dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            {message}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {getEmotionMessage()}
          </p>
        </div>
      </div>
      <div 
        style={{ 
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none'
        }}
      >
        {isVisible && (
          <div className="fixed inset-0 pointer-events-none">
            <div 
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at ${width/2}px ${height/2}px, 
                  rgba(255,255,255,0.1) 0%, 
                  rgba(255,255,255,0.05) 25%, 
                  transparent 50%)`
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
} 