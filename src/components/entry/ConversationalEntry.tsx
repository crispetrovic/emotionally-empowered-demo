import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import VoiceInput from '@/components/ui/VoiceInput';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useEmotions } from '@/hooks/useEmotions';
import { useAuth } from '@/context/AuthContext';
import { sanitizeInput } from '@/utils/validation';
import { trackPerformance } from '@/utils/performance';

interface ConversationalEntryProps {
  onComplete: (data: {
    emotion: string;
    location: string;
    description: string;
    action: string;
    summary: string;
  }) => void;
}

const locations = [
  { value: 'home', label: 'Home' },
  { value: 'work', label: 'Work' },
  { value: 'school', label: 'School' },
  { value: 'outdoors', label: 'Outdoors' },
  { value: 'other', label: 'Other' }
];

const actions = [
  { value: 'log', label: 'Just log this entry, please.' },
  { value: 'empowerment', label: 'Create an empowerment plan' },
  { value: 'view-empowerment', label: 'View existing plans of empowerment' },
  { value: 'affirmation', label: 'Create a positive affirmation' },
  { value: 'view-affirmation', label: 'View existing positive affirmations' },
  { value: 'root-cause', label: 'Do a root cause analysis' },
  { value: 'view-root-cause', label: 'View existing root cause analyses' }
];

export default function ConversationalEntry({ onComplete }: ConversationalEntryProps) {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    emotion: '',
    location: '',
    description: '',
    action: '',
    summary: ''
  });
  const [typing, setTyping] = useState(false);
  const { emotions } = useEmotions();
  const maxChars = 300;

  const { user } = useAuth();
  const firstName = user?.displayName?.split(' ')[0] || 'Friend';
  
  // Track component performance with logging enabled
  const performanceTracker = trackPerformance('ConversationalEntry-Render', true, true);

  // Track component mount and emotions load
  useEffect(() => {
    performanceTracker.mark('Component mounted');
    
    // Check if emotions are already loaded from prefetch
    if (emotions.length > 0) {
      performanceTracker.mark(`Using prefetched emotions (${emotions.length})`);
    }
    
    // End performance tracking when component unmounts
    return () => {
      performanceTracker.end();
    };
  }, []);
  
  // Track when emotions are loaded if they weren't available initially
  useEffect(() => {
    if (emotions.length > 0) {
      performanceTracker.mark(`Emotions available: ${emotions.length}`);
    }
  }, [emotions]);
  
  // Track step changes
  useEffect(() => {
    if (step > 0) {
      performanceTracker.mark(`Navigated to step ${step}`);
    }
  }, [step]);

  const questions = [
    {
      question: "How are you feeling right now, {firstName}?",
      subtext: "Select the emotion that best matches how you feel.",
      input: "emotion"
    },
    {
      question: "Where are you right now?",
      subtext: "Your environment can have a big impact on your emotions.",
      input: "location"
    },
    {
      question: "Would you like to tell me more about what's making you feel this way?",
      subtext: "You can type or use your voice to describe what's happening.",
      input: "description"
    },
    {
      question: "Thank you for sharing. What would you like to do with these feelings?",
      subtext: "I can help you process this in different ways.",
      input: "action"
    }
  ];

  const handleNext = () => {
    performanceTracker.mark(`Proceeding from step ${step}`);
    
    if (step < questions.length - 1) {
      setTyping(true);
      setTimeout(() => {
        setStep(prev => prev + 1);
        setTyping(false);
      }, 500);
    } else {
      performanceTracker.mark('Completing entry');
      onComplete(formData);
    }
  };

  const handleBack = () => {
    performanceTracker.mark(`Going back from step ${step}`);
    
    setTyping(true);
    setTimeout(() => {
      setStep(prev => prev - 1);
      setTyping(false);
    }, 500);
  };

  const handleEmotionSelect = (emotion: string) => {
    performanceTracker.mark(`Selected emotion: ${emotion}`);
    
    setFormData(prev => ({ ...prev, emotion }));
    handleNext();
  };

  const handleLocationSelect = (location: string) => {
    performanceTracker.mark(`Selected location: ${location}`);
    
    setFormData(prev => ({ ...prev, location }));
    handleNext();
  };

  const renderInput = () => {
    const currentQ = questions[step];
    
    switch (currentQ.input) {
      case 'emotion':
        return (
          <div 
            className="grid grid-cols-3 gap-2"
            data-tour="emotion-grid"
            data-testid="emotion-grid"
          >
            {emotions.map(emotion => (
              <button
                key={emotion.id}
                onClick={() => handleEmotionSelect(emotion.name)}
                className={`px-4 py-2 rounded-lg text-sm border transition-colors ${
                  emotion.displayName === 'Embarrassed' ? 'emotion-embarrassed' : ''
                }`}
                style={{
                  backgroundColor: emotion.color,
                  borderColor: emotion.color,
                  color: 'white'
                }}
              >
                {emotion.displayName}
              </button>
            ))}
          </div>
        );
      
      case 'location':
        return (
          <div 
            className="grid grid-cols-2 gap-2 location-buttons" 
            data-tour="location-grid"
            data-testid="location-grid"
          >
            {locations.map(loc => (
              <button
                key={loc.value}
                onClick={() => handleLocationSelect(loc.value)}
                className="px-4 py-2 rounded-lg text-sm border border-purple-200 dark:border-purple-700 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors theme-transition"
              >
                {loc.label}
              </button>
            ))}
          </div>
        );
      
      case 'description':
        return (
          <div className="space-y-4">
            <VoiceInput
              onTextUpdate={(text: string) => setFormData(prev => ({ 
                ...prev, 
                description: sanitizeInput.description(text) 
              }))}
              value={formData.description}
              maxLength={maxChars}
            >
              <Input
                name="description"
                value={formData.description}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData(prev => ({ 
                  ...prev, 
                  description: sanitizeInput.description(e.target.value) 
                }))}
                placeholder="Describe your experience..."
                maxLength={maxChars}
                className="w-full"
              />
            </VoiceInput>
            <div className="flex justify-end">
              <span className="text-sm text-gray-500 dark:text-gray-400 theme-transition">
                {formData.description.length}/{maxChars}
              </span>
            </div>
          </div>
        );
      
      case 'action':
        return (
          <div className="grid grid-cols-1 gap-2 w-1/2 mx-auto" data-testid="action-grid">
            {actions.map(action => {
              // Map action values to test IDs
              const testIdMap: { [key: string]: string } = {
                'log': 'complete-log',
                'empowerment': 'complete-empowerment',
                'view-empowerment': 'view-empowerment',
                'affirmation': 'complete-affirmation',
                'view-affirmation': 'view-affirmation',
                'root-cause': 'complete-root-cause',
                'view-root-cause': 'view-root-cause'
              };

              return (
                <button
                  key={action.value}
                  data-testid={testIdMap[action.value]}
                  onClick={() => {
                    // Create updated form data with action value
                    const updatedFormData = {
                      ...formData,
                      action: action.value
                    };
                    
                    // Update state and call onComplete with the new data
                    setFormData(updatedFormData);
                    onComplete(updatedFormData);
                  }}
                  className="px-4 py-3 rounded-lg text-sm border border-purple-200 dark:border-purple-700 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors text-left theme-transition"
                >
                  {action.label}
                </button>
              );
            })}
          </div>
        );
    }
  };

  return (
    <div className="make-entry-container space-y-6">
      <div className="space-y-2">
        {step > 0 && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={handleBack}
            className="text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 text-sm flex items-center gap-1 mb-4 theme-transition"
          >
            ← Back
          </motion.button>
        )}
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-semibold text-gray-900 dark:text-white theme-transition"
        >
          {questions[step].question.replace('{firstName}', firstName)}
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-gray-600 dark:text-gray-300 theme-transition"
        >
          {questions[step].subtext}
        </motion.p>
      </div>
      
      <AnimatePresence mode="wait">
        {!typing && (
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {renderInput()}
          </motion.div>
        )}
      </AnimatePresence>

      {formData[questions[step].input as keyof typeof formData] && 
       !['emotion', 'location'].includes(questions[step].input) &&
       !formData.action?.startsWith('view-') && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex justify-end"
        >
          <Button onClick={handleNext}>
            {step < questions.length - 1 ? 'Continue' : 'Complete'}
          </Button>
        </motion.div>
      )}
    </div>
  );
} 