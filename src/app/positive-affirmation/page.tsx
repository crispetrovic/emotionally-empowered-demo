'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import VoiceInput from '@/components/ui/VoiceInput';
import Button from '@/components/ui/Button';
import { useEntries } from '@/context/EntriesContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import toast, { Toaster } from 'react-hot-toast';
import { sanitizeInput } from '@/utils/validation';
import SuccessModal from '@/components/ui/SuccessModal';
import logger from '@/utils/logger';

export default function PositiveAffirmationPage() {
  const router = useRouter();
  const { entries } = useEntries();
  const { user } = useAuth();
  const [affirmation, setAffirmation] = useState({
    currentSituation: '',
    negativeThoughts: '',
    affirmationStatement: '',
    evidence: '',
    dailyPractice: ''
  });
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Get the most recent entry's description
  useEffect(() => {
    if (entries.length > 0) {
      const latestEntry = entries[0]; // Entries are ordered by timestamp desc
      setAffirmation(prev => ({
        ...prev,
        currentSituation: latestEntry.description
      }));
    }
  }, [entries]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    logger.debug('Input change:', { name, value });
    
    // Sanitize all text inputs consistently
    const sanitizedValue = sanitizeInput.description(value);
    
    // Update state with sanitized value
    setAffirmation(prev => ({ 
      ...prev, 
      [name]: sanitizedValue 
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    logger.debug('handleSubmit called', { user: user?.uid, entriesCount: entries?.length });
    if (!user) return;
    
    // Validate that we have values
    if (!affirmation.negativeThoughts || !affirmation.affirmationStatement || 
        !affirmation.evidence || !affirmation.dailyPractice) {
      toast.error('Please fill out all fields');
      return;
    }

    logger.debug('handleSubmit called, about to set showSuccess');
    
    setLoading(true);
    try {
      // Get the latest entry to update
      const latestEntry = entries[0];
      if (!latestEntry) {
        throw new Error('No entry found to update');
      }

      // Ensure we have non-empty values
      const updatedAffirmation = {
        currentSituation: affirmation.currentSituation.trim(),
        negativeThoughts: affirmation.negativeThoughts.trim(),
        affirmationStatement: affirmation.affirmationStatement.trim(),
        evidence: affirmation.evidence.trim(),
        dailyPractice: affirmation.dailyPractice.trim(),
        completedAt: new Date().toISOString()
      };

      logger.debug('Updating with:', updatedAffirmation);

      // Update the entry with the affirmation
      const entryRef = doc(db, `users/${user.uid}/entries/${latestEntry.id}`);
      await updateDoc(entryRef, {
        positiveAffirmation: updatedAffirmation
      });

      logger.debug('Setting showSuccess to true');
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        router.push('/positive-affirmation/view');
      }, 3000);
    } catch (error) {
      logger.error('Error saving affirmation:', error instanceof Error ? error : new Error(String(error)));
      toast.error('Failed to save affirmation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Create Positive Affirmation" showBack={true}>
      <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
        <Card>
          <h2 className="text-xl font-semibold text-purple-700 mb-6">
            Create Your Positive Affirmation
          </h2>
          
          <div className="space-y-6">
            <Input
              label="What's the current situation?"
              name="currentSituation"
              value={affirmation.currentSituation}
              onChange={handleChange}
              multiline
              rows={3}
              required
              placeholder="Describe the situation you want to transform with positive affirmations."
              disabled // Make this field read-only since it's pulled from the entry
            />

            <VoiceInput
              onTextUpdate={(text: string) => setAffirmation(prev => ({ 
                ...prev, 
                negativeThoughts: sanitizeInput.description(text) 
              }))}
              value={affirmation.negativeThoughts}
              isMultiline={true}
            >
              <Input
                label="What negative thoughts do you want to change?"
                name="negativeThoughts"
                value={affirmation.negativeThoughts}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="List the negative thoughts or beliefs you want to transform."
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => setAffirmation(prev => ({ 
                ...prev, 
                affirmationStatement: sanitizeInput.description(text) 
              }))}
              value={affirmation.affirmationStatement}
              isMultiline={true}
            >
              <Input
                label="Write your positive affirmation statement"
                name="affirmationStatement"
                value={affirmation.affirmationStatement}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="Create a positive, present-tense statement that counters the negative thoughts."
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => setAffirmation(prev => ({ 
                ...prev, 
                evidence: sanitizeInput.description(text) 
              }))}
              value={affirmation.evidence}
              isMultiline={true}
            >
              <Input
                label="What evidence supports your affirmation?"
                name="evidence"
                value={affirmation.evidence}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="List past experiences or facts that support your positive affirmation."
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => setAffirmation(prev => ({ 
                ...prev, 
                dailyPractice: sanitizeInput.description(text) 
              }))}
              value={affirmation.dailyPractice}
              isMultiline={true}
            >
              <Input
                label="How will you practice this daily?"
                name="dailyPractice"
                value={affirmation.dailyPractice}
                onChange={handleChange}
                multiline
                rows={2}
                required
                placeholder="Describe when and how you'll practice this affirmation each day."
              />
            </VoiceInput>
          </div>
        </Card>

        <div className="flex space-x-4">
          <Button type="button" onClick={() => router.back()} variant="secondary" fullWidth>
            Cancel
          </Button>
          <Button type="submit" fullWidth disabled={loading}>
            {loading ? 'Saving...' : 'Save Affirmation'}
          </Button>
        </div>
      </form>

      <Toaster />
      <SuccessModal isOpen={showSuccess} onClose={() => setShowSuccess(false)} message="Positive affirmation saved successfully!" />
    </Layout>
  );
} 