import { useState } from 'react';
import Button from '@/components/ui/Button';
import toast from 'react-hot-toast';

export default function AddTestEntries() {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/test-entries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to add test entries');
      }

      const entries = await response.json();
      console.log('Added test entries:', entries);

      toast.success('Added 10 test entries successfully!', {
        style: {
          background: '#7E57C2', // purple-500
          color: '#FFFFFF',
        },
        iconTheme: {
          primary: '#FFFFFF',
          secondary: '#7E57C2',
        },
      });
    } catch (error) {
      console.error('Error adding test entries:', error);
      toast.error('Failed to add test entries. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleClick}
      disabled={loading}
      className="mt-4"
    >
      {loading ? 'Adding test entries...' : 'Add test entries'}
    </Button>
  );
} 