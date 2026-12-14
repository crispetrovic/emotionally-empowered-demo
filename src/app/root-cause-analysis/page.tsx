'use client';

import { useState, useEffect } from 'react';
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
import VoiceInput from '@/components/ui/VoiceInput';
import { sanitizeInput } from '@/utils/validation';
import SuccessModal from '@/components/ui/SuccessModal';
import logger from '@/utils/logger';

export default function RootCauseAnalysisPage() {
  const router = useRouter();
  const { entries } = useEntries();
  const { user } = useAuth();
  const [analysis, setAnalysis] = useState({
    situation: '',
    thoughts: '',
    emotions: '',
    behavior: '',
    rootCause: '',
    whyFelt: '',
    whyImpactful: '',
    whyThink: '',
    finalRootCause: ''
  });
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Get the most recent entry's description
  useEffect(() => {
    if (entries.length > 0) {
      const latestEntry = entries[0]; // Entries are ordered by timestamp desc
      setAnalysis(prev => ({
        ...prev,
        situation: latestEntry.description
      }));
    }
  }, [entries]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setAnalysis(prev => ({ ...prev, [name]: value }));
  };

  const handleVoiceInput = (field: string, text: string) => {
    setAnalysis(prev => ({
      ...prev,
      [field]: sanitizeInput.description(text)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    // Validate all fields have values
    for (const [key, value] of Object.entries(analysis)) {
      if (!value.trim()) {
        toast.error(`Please fill in the "${key}" field`);
        return;
      }
    }
    
    setLoading(true);
    try {
      // Get the most recent entry with root-cause action
      const latestRootCauseEntry = entries.find(entry => entry.action === 'root-cause');
      
      if (!latestRootCauseEntry) {
        // Fallback to the most recent entry if no specific root-cause entry is found
        const latestEntry = entries[0];
        if (!latestEntry) {
          throw new Error('No entry found to update');
        }
        
        // Update the entry with the root cause analysis
        const entryRef = doc(db, `users/${user.uid}/entries/${latestEntry.id}`);
        await updateDoc(entryRef, {
          rootCauseAnalysis: {
            situation: analysis.situation || "Not provided",
            thoughts: analysis.thoughts || "Not provided",
            emotions: analysis.emotions || "Not provided",
            behavior: analysis.behavior || "Not provided",
            rootCause: analysis.rootCause || "Not provided",
            whyFelt: analysis.whyFelt || "Not provided",
            whyImpactful: analysis.whyImpactful || "Not provided",
            whyThink: analysis.whyThink || "Not provided",
            finalRootCause: analysis.finalRootCause || "Not provided",
            completedAt: new Date().toISOString()
          }
        });
      } else {
        // Update the specific root-cause entry
        const entryRef = doc(db, `users/${user.uid}/entries/${latestRootCauseEntry.id}`);
        await updateDoc(entryRef, {
          rootCauseAnalysis: {
            situation: analysis.situation || "Not provided",
            thoughts: analysis.thoughts || "Not provided",
            emotions: analysis.emotions || "Not provided",
            behavior: analysis.behavior || "Not provided",
            rootCause: analysis.rootCause || "Not provided",
            whyFelt: analysis.whyFelt || "Not provided",
            whyImpactful: analysis.whyImpactful || "Not provided",
            whyThink: analysis.whyThink || "Not provided",
            finalRootCause: analysis.finalRootCause || "Not provided",
            completedAt: new Date().toISOString()
          }
        });
      }

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        router.push('/root-cause-analysis/view');
      }, 3000);
    } catch (error) {
      logger.error('Error saving root cause analysis:', error instanceof Error ? error : new Error(String(error)));
      toast.error('Failed to save analysis. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Root Cause Analysis" showBack={true}>
      <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
        <Card>
          <h2 className="text-xl font-semibold text-purple-700 mb-6">
            Root Cause Analysis
          </h2>
          
          <div className="space-y-6">
            <Input
              label="Describe the situation *"
              name="situation"
              value={analysis.situation}
              onChange={handleChange}
              multiline
              rows={3}
              required
              placeholder="What happened? Be specific about the events that occurred."
              disabled // Make this field read-only since it's pulled from the entry
            />

            <VoiceInput
              onTextUpdate={(text: string) => handleVoiceInput('thoughts', text)}
              value={analysis.thoughts}
              isMultiline={true}
            >
              <Input
                label="What were your thoughts? *"
                name="thoughts"
                value={analysis.thoughts}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="What went through your mind during this situation?"
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => handleVoiceInput('behavior', text)}
              value={analysis.behavior}
              isMultiline={true}
            >
              <Input
                label="How did you behave? *"
                name="behavior"
                value={analysis.behavior}
                onChange={handleChange}
                multiline
                rows={2}
                required
                placeholder="What actions did you take in response?"
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => handleVoiceInput('emotions', text)}
              value={analysis.emotions}
              isMultiline={true}
            >
              <Input
                label="Why do you think you felt how you did? *"
                name="emotions"
                value={analysis.emotions}
                onChange={handleChange}
                multiline
                rows={2}
                required
                placeholder="Why did you experience these emotions?"
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => handleVoiceInput('whyFelt', text)}
              value={analysis.whyFelt}
              isMultiline={true}
            >
              <Input
                label="Why did what happen cause you to feel that way? *"
                name="whyFelt"
                value={analysis.whyFelt}
                onChange={handleChange}
                multiline
                rows={2}
                required
                placeholder="What about the situation triggered these feelings?"
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => handleVoiceInput('whyImpactful', text)}
              value={analysis.whyImpactful}
              isMultiline={true}
            >
              <Input
                label="Why was this impactful for you? *"
                name="whyImpactful"
                value={analysis.whyImpactful}
                onChange={handleChange}
                multiline
                rows={2}
                required
                placeholder="What made this situation significant to you?"
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => handleVoiceInput('whyThink', text)}
              value={analysis.whyThink}
              isMultiline={true}
            >
              <Input
                label="Why do you think that is? *"
                name="whyThink"
                value={analysis.whyThink}
                onChange={handleChange}
                multiline
                rows={2}
                required
                placeholder="What past experiences or beliefs might be influencing this?"
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => handleVoiceInput('rootCause', text)}
              value={analysis.rootCause}
              isMultiline={true}
            >
              <Input
                label="What do you think is the root cause? *"
                name="rootCause"
                value={analysis.rootCause}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="What underlying beliefs or past experiences might be influencing your reaction?"
              />
            </VoiceInput>

            <VoiceInput
              onTextUpdate={(text: string) => handleVoiceInput('finalRootCause', text)}
              value={analysis.finalRootCause}
              isMultiline={true}
            >
              <Input
                label="What do you think is the root cause, and why? *"
                name="finalRootCause"
                value={analysis.finalRootCause}
                onChange={handleChange}
                multiline
                rows={3}
                required
                placeholder="What underlying patterns or causes do you see, and why do you think they exist?"
              />
            </VoiceInput>
          </div>
        </Card>

        <div className="flex space-x-4">
          <Button type="button" onClick={() => router.back()} variant="secondary" fullWidth>
            Cancel
          </Button>
          <Button type="submit" fullWidth disabled={loading}>
            {loading ? 'Saving...' : 'Save Analysis'}
          </Button>
        </div>
      </form>
      <SuccessModal isOpen={showSuccess} onClose={() => setShowSuccess(false)} message="Root cause analysis saved successfully!" />
    </Layout>
  );
} 