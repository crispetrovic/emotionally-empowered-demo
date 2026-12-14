import { Entry } from '@/types/entry';

export const exportToCSV = (entries: Entry[]) => {
  // Convert entries to CSV format
  const headers = [
    'Date',
    'Current Situation',
    'Negative Thoughts',
    'Affirmation',
    'Evidence',
    'Daily Practice',
    'Emotions'
  ];

  const rows = entries.map(entry => [
    entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : '',
    entry.positiveAffirmation?.currentSituation || '',
    entry.positiveAffirmation?.negativeThoughts || '',
    entry.positiveAffirmation?.affirmationStatement || '',
    entry.positiveAffirmation?.evidence || '',
    entry.positiveAffirmation?.dailyPractice || '',
    entry.emotions?.join(', ') || ''
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  // Create a Blob and download the file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `positive-affirmations-${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
} 