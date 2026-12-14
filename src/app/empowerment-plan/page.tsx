'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useEntries } from '@/context/EntriesContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { sanitizeInput } from '@/utils/validation';
import VoiceInput from '@/components/ui/VoiceInput';
import SuccessModal from '@/components/ui/SuccessModal';
import logger from '@/utils/logger';

export default function EmpowermentPlanPage() {
  const router = useRouter();
  const { entries, refreshEntries } = useEntries();
  const { user } = useAuth();
  const [plan, setPlan] = useState({
    goal: '',
    strengths: '',
    challenges: '',
    resources: '',
    actionSteps: ''
  });
  const [loading, setLoading] = useState(false);
  const [emotion, setEmotion] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  // Get the most recent entry's emotion
  useEffect(() => {
    if (entries.length > 0) {
      const latestEntry = entries[0]; // Entries are ordered by timestamp desc
      setEmotion(latestEntry.emotion);
    }
  }, [entries]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setPlan(prev => ({ ...prev, [name]: sanitizeInput.description(value) }));
  };

  const handleVoiceInput = useCallback((field: string, text: string) => {
    setPlan(prev => ({
      ...prev,
      [field]: sanitizeInput.description(text)
    }));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all required fields
    if (!plan.goal || !plan.strengths || !plan.challenges || !plan.resources || !plan.actionSteps) {
      toast.error('Please fill in all required fields.');
      return;
    }

    setLoading(true);

    try {
      // Get the latest entry reference
      const latestEntry = entries[0];
      if (!latestEntry?.id || !user?.uid) {
        throw new Error('No entry or user found');
      }

      const entryRef = doc(db, 'users', user.uid, 'entries', latestEntry.id);

      // Update the document with empowerment plan
      await updateDoc(entryRef, {
        empowermentPlan: {
          goal: plan.goal,
          strengths: plan.strengths,
          challenges: plan.challenges,
          resources: plan.resources,
          actionSteps: plan.actionSteps,
          completedAt: new Date().toISOString()
        }
      });

      // Refresh entries to ensure latest data is available
      await refreshEntries();

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        router.push('/home');
      }, 3000);
    } catch (error) {
      logger.error('Error saving empowerment plan:', error instanceof Error ? error : new Error(String(error)));
      toast.error('Failed to save empowerment plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Create Empowerment Plan" showBack={true}>
      <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in" role="form">
        <Card>
          <h2 className="text-xl font-semibold text-purple-700 mb-6">
            Create Your Empowerment Plan
          </h2>
          
          <div className="space-y-6">
            <VoiceInput onTextUpdate={(text) => handleVoiceInput('goal', text)}>
              <Input
                label="What is your goal?"
                name="goal"
                value={plan.goal}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="What specific outcome would you like to achieve?"
              />
            </VoiceInput>

            <VoiceInput onTextUpdate={(text) => handleVoiceInput('strengths', text)}>
              <Input
                label="What are your strengths?"
                name="strengths"
                value={plan.strengths}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="List your personal strengths that will help you achieve this goal."
              />
            </VoiceInput>

            <VoiceInput onTextUpdate={(text) => handleVoiceInput('challenges', text)}>
              <Input
                label="What challenges might you face?"
                name="challenges"
                value={plan.challenges}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="What obstacles or difficulties might you encounter?"
              />
            </VoiceInput>

            <VoiceInput onTextUpdate={(text) => handleVoiceInput('resources', text)}>
              <Input
                label="What resources do you need?"
                name="resources"
                value={plan.resources}
                onChange={handleChange}
                multiline
                rows={2}
                required
                placeholder="What tools, information, or support will help you succeed?"
              />
            </VoiceInput>

            <VoiceInput onTextUpdate={(text) => handleVoiceInput('actionSteps', text)}>
              <Input
                label={`When I feel ${emotion.toLowerCase()}, I will...`}
                name="actionSteps"
                value={plan.actionSteps}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="List the specific steps you will take when this emotion arises."
              />
            </VoiceInput>
          </div>
        </Card>

        <div className="flex space-x-4">
          <Button type="button" onClick={() => router.back()} variant="secondary" fullWidth>
            Cancel
          </Button>
          <Button type="submit" fullWidth disabled={loading}>
            {loading ? 'Saving...' : 'Save Plan'}
          </Button>
        </div>
      </form>
      <SuccessModal isOpen={showSuccess} onClose={() => setShowSuccess(false)} message="Empowerment plan saved successfully!" />
    </Layout>
  );
} 