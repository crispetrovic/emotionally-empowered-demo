/**
 * Tests for Lesson 4 & 5 Completion Criteria
 * 
 * This test suite validates the core completion logic for lessons 4 & 5:
 * - Both lessons require exactly 7 unique days with journal entries
 * - Tests boundary conditions (6 vs 7 vs 8+ days)
 * - Tests data validation and edge cases
 * - Tests integration with entriesByDate processing
 * 
 * [2025-07-01] Added comprehensive test coverage for lesson completion criteria
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { doc, getDoc } from 'firebase/firestore';
import ChallengeCompletion from '@/components/lessons/ChallengeCompletion';
import { useAuth } from '@/context/AuthContext';

// Mock Firebase
jest.mock('@/lib/firebase', () => ({
  db: {
    collection: jest.fn(),
    doc: jest.fn(),
  }
}));

// Mock Firestore methods
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  collection: jest.fn(),
}));

// Mock Auth Context
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

// Mock CountdownTimer component
jest.mock('@/components/ui/CountdownTimer', () => {
  return function MockCountdownTimer({ onComplete }: { onComplete: () => void }) {
    return (
      <div data-testid="countdown-timer">
        <button data-testid="timer-complete-button" onClick={onComplete}>
          Complete Timer
        </button>
      </div>
    );
  };
});

describe('Lesson 4 & 5 Completion Criteria', () => {
  const mockUser = {
    uid: 'test-user-123',
    email: 'test@example.com'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    (useAuth as jest.Mock).mockReturnValue({
      user: mockUser,
      isAuthInitialized: true
    });

    (doc as jest.Mock).mockReturnValue({});
  });

  describe('Lesson 4 Completion Criteria', () => {
    it('should NOT be complete with exactly 6 unique entry dates', async () => {
      // Mock data with exactly 6 unique dates (boundary condition)
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4',
            entryDates: [
              '2023-01-01', '2023-01-02', '2023-01-03',
              '2023-01-04', '2023-01-05', '2023-01-06'
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should show incomplete status (6/7 days)
        expect(screen.getByText('6/7 days completed')).toBeInTheDocument();
      });
    });

    it('should be complete with exactly 7 unique entry dates', async () => {
      // Mock data with exactly 7 unique dates (completion threshold)
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4',
            entryDates: [
              '2023-01-01', '2023-01-02', '2023-01-03',
              '2023-01-04', '2023-01-05', '2023-01-06', '2023-01-07'
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should show completed status
        expect(screen.getByText('🎉 Challenge completed! Lesson 5 is now unlocked.')).toBeInTheDocument();
      });
    });

    it('should be complete with more than 7 unique entry dates', async () => {
      // Mock data with 10 unique dates (above threshold)
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4',
            entryDates: [
              '2023-01-01', '2023-01-02', '2023-01-03', '2023-01-04', '2023-01-05',
              '2023-01-06', '2023-01-07', '2023-01-08', '2023-01-09', '2023-01-10'
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should show completed status
        expect(screen.getByText('🎉 Challenge completed! Lesson 5 is now unlocked.')).toBeInTheDocument();
      });
    });

    it('should handle empty entryDates array', async () => {
      // Mock data with no entry dates
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4',
            entryDates: []
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should show "Make an Entry" button when no entries exist
        expect(screen.getByText('Make an Entry')).toBeInTheDocument();
        // Progress section should not be displayed when no entries
        expect(screen.queryByText('0/7 days completed')).not.toBeInTheDocument();
      });
    });

    it('should handle missing entryDates property', async () => {
      // Mock data without entryDates property
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4'
            // No entryDates property
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should show "Make an Entry" button when entryDates is missing
        expect(screen.getByText('Make an Entry')).toBeInTheDocument();
        // Progress section should not be displayed
        expect(screen.queryByText('0/7 days completed')).not.toBeInTheDocument();
      });
    });

    it('should handle null/undefined entry dates', async () => {
      // Mock data with null/undefined values in entryDates
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4',
            entryDates: [
              '2023-01-01', null, '2023-01-03',
              undefined, '2023-01-05', '', '2023-01-07'
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should only count valid dates (4 valid dates)
        expect(screen.getByText('4/7 days completed')).toBeInTheDocument();
      });
    });

    it('should handle duplicate entry dates (same day multiple entries)', async () => {
      // Mock data with duplicate dates (should count as unique days)
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4',
            entryDates: [
              '2023-01-01', '2023-01-01', '2023-01-02', // Day 1 appears twice
              '2023-01-03', '2023-01-03', '2023-01-04', // Day 3 appears twice
              '2023-01-05', '2023-01-06', '2023-01-07'
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should show completed (7 unique days despite duplicates)
        expect(screen.getByText('🎉 Challenge completed! Lesson 5 is now unlocked.')).toBeInTheDocument();
      });
    });

    it('should handle entryDates as non-array value', async () => {
      // Mock data with entryDates as non-array
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4',
            entryDates: 'not-an-array'
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should handle gracefully and show "Make an Entry" button
        expect(screen.getByText('Make an Entry')).toBeInTheDocument();
        // Progress section should not be displayed for invalid data
        expect(screen.queryByText('0/7 days completed')).not.toBeInTheDocument();
      });
    });
  });

  describe('Lesson 5 Completion Criteria', () => {
    it('should NOT be complete with exactly 6 unique entry dates', async () => {
      // Mock data with exactly 6 unique dates
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '5',
            entryDates: [
              '2023-01-01', '2023-01-02', '2023-01-03',
              '2023-01-04', '2023-01-05', '2023-01-06'
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={5} />);

      await waitFor(() => {
        // Should show incomplete status
        expect(screen.getByText('6/7 days completed')).toBeInTheDocument();
      });
    });

    it('should be complete with exactly 7 unique entry dates', async () => {
      // Mock data with exactly 7 unique dates
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '5',
            entryDates: [
              '2023-01-01', '2023-01-02', '2023-01-03',
              '2023-01-04', '2023-01-05', '2023-01-06', '2023-01-07'
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={5} />);

      await waitFor(() => {
        // Should show completed status (different message for lesson 5)
        expect(screen.getByText('🎉 Challenge completed!')).toBeInTheDocument();
      });
    });

    it('should be complete with more than 7 unique entry dates', async () => {
      // Mock data with 12 unique dates
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '5',
            entryDates: [
              '2023-01-01', '2023-01-02', '2023-01-03', '2023-01-04',
              '2023-01-05', '2023-01-06', '2023-01-07', '2023-01-08',
              '2023-01-09', '2023-01-10', '2023-01-11', '2023-01-12'
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={5} />);

      await waitFor(() => {
        // Should show completed status
        expect(screen.getByText('🎉 Challenge completed!')).toBeInTheDocument();
      });
    });

    it('should handle the same edge cases as lesson 4', async () => {
      // Test empty array
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '5',
            entryDates: []
          }]
        })
      });

      render(<ChallengeCompletion lessonId={5} />);

      await waitFor(() => {
        // Should show "Make an Entry" button when no entries exist
        expect(screen.getByText('Make an Entry')).toBeInTheDocument();
        // Progress section should not be displayed when no entries
        expect(screen.queryByText('0/7 days completed')).not.toBeInTheDocument();
      });
    });
  });

  describe('Boundary Condition Edge Cases', () => {
    it('should handle exactly 7 days with mixed valid/invalid dates', async () => {
      // Mock data with exactly 7 valid dates mixed with invalid ones
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4',
            entryDates: [
              '2023-01-01', '', '2023-01-02', null,
              '2023-01-03', undefined, '2023-01-04',
              '2023-01-05', 'invalid-date', '2023-01-06',
              '2023-01-07', false, true
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should be complete with exactly 7 valid unique dates
        expect(screen.getByText('🎉 Challenge completed! Lesson 5 is now unlocked.')).toBeInTheDocument();
      });
    });

    it('should handle date format variations', async () => {
      // Mock data with different date formats (should normalize to YYYY-MM-DD)
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [{
            lessonId: '4',
            entryDates: [
              '2023-01-01',           // Standard format
              '2023-01-02T10:30:00Z', // ISO with time
              '2023-01-03T00:00:00.000Z', // Full ISO
              '2023-01-04',
              '2023-01-05',
              '2023-01-06',
              '2023-01-07'
            ]
          }]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should correctly count 7 unique days regardless of time format
        expect(screen.getByText('🎉 Challenge completed! Lesson 5 is now unlocked.')).toBeInTheDocument();
      });
    });

    it('should handle non-existent completion document', async () => {
      // Mock no document exists
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => false
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should show "Make an Entry" button when no document exists
        expect(screen.getByText('Make an Entry')).toBeInTheDocument();
        // Progress section should not be displayed
        expect(screen.queryByText('0/7 days completed')).not.toBeInTheDocument();
      });
    });

    it('should handle completion array with wrong lesson ID', async () => {
      // Mock data with completions for other lessons
      (getDoc as jest.Mock).mockResolvedValue({
        exists: () => true,
        data: () => ({
          completions: [
            {
              lessonId: '1',
              entryDates: ['2023-01-01', '2023-01-02', '2023-01-03']
            },
            {
              lessonId: '3',
              entryDates: ['2023-01-04', '2023-01-05']
            }
            // No lesson 4 completion
          ]
        })
      });

      render(<ChallengeCompletion lessonId={4} />);

      await waitFor(() => {
        // Should show "Make an Entry" button when no matching lesson completion found
        expect(screen.getByText('Make an Entry')).toBeInTheDocument();
        // Progress section should not be displayed
        expect(screen.queryByText('0/7 days completed')).not.toBeInTheDocument();
      });
    });
  });

  describe('Progress Display Validation', () => {
    it('should correctly display progress for various day counts', async () => {
      const testCases = [
        { days: 0, expected: 'Make an Entry', isButton: true },
        { days: 1, expected: '1/7 days completed', isButton: false },
        { days: 3, expected: '3/7 days completed', isButton: false },
        { days: 6, expected: '6/7 days completed', isButton: false },
        { days: 7, expected: '🎉 Challenge completed! Lesson 5 is now unlocked.', isButton: false },
        { days: 10, expected: '🎉 Challenge completed! Lesson 5 is now unlocked.', isButton: false }
      ];

      for (const testCase of testCases) {
        // Generate the appropriate number of unique dates
        const entryDates = Array.from({ length: testCase.days }, (_, i) => 
          `2023-01-${String(i + 1).padStart(2, '0')}`
        );

        (getDoc as jest.Mock).mockResolvedValue({
          exists: () => true,
          data: () => ({
            completions: [{
              lessonId: '4',
              entryDates
            }]
          })
        });

        const { unmount } = render(<ChallengeCompletion lessonId={4} />);

        await waitFor(() => {
          if (testCase.isButton) {
            // For 0 days, expect the button and no progress text
            expect(screen.getByText(testCase.expected)).toBeInTheDocument();
            expect(screen.queryByText('0/7 days completed')).not.toBeInTheDocument();
          } else {
            // For 1+ days, expect the progress text
            expect(screen.getByText(testCase.expected)).toBeInTheDocument();
          }
        });

        unmount();
        jest.clearAllMocks();
      }
    });
  });
}); 