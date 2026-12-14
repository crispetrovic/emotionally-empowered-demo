import React from 'react';

interface EntryData {
  emotion: string;
  location: string;
  description: string;
  action: string;
  summary: string;
}

interface SimpleEntryProps {
  onComplete: (data: EntryData) => void;
}

export default function SimpleEntry({ onComplete }: SimpleEntryProps) {
  return (
    <div className="p-4 border rounded">
      <h2 className="text-xl font-semibold mb-4">Simple Entry Form</h2>
      <p className="mb-4">This is a simplified version of the entry component for testing.</p>
      <button 
        onClick={() => onComplete({
          emotion: 'HAPPY',
          location: 'home',
          description: 'Test entry',
          action: 'log',
          summary: 'Test entry'
        })}
        className="px-4 py-2 bg-purple-600 text-white rounded"
      >
        Submit Test Entry
      </button>
    </div>
  );
} 