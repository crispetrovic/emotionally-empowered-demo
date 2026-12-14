import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import EmotionHeatmap from '@/components/charts/EmotionHeatmap';
import { format, subDays } from 'date-fns';
import { Entry } from '@/types/entry';

// Mock ResizeObserver
class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserver;

// Mock Firebase
jest.mock('@/lib/firebase', () => ({
  auth: {
    currentUser: { uid: 'test-user' }
  },
  db: {
    collection: jest.fn(() => ({
      where: jest.fn(() => ({
        get: jest.fn(() => Promise.resolve({
          docs: []
        }))
      }))
    }))
  }
}));

// Mock the recharts components
jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
  ScatterChart: ({ children, margin }: { children: React.ReactNode; margin: any }) => (
    <div data-testid="scatter-chart">{children}</div>
  ),
  XAxis: ({ type, dataKey, domain, tickCount, tick, tickFormatter }: any) => (
    <div data-testid="x-axis">
      {[0, 1, 2, 3, 4, 5, 6].map(value => (
        <span key={value}>{tickFormatter(value)}</span>
      ))}
    </div>
  ),
  YAxis: ({ type, dataKey, domain, tickCount, tick, tickFormatter }: any) => (
    <div data-testid="y-axis">
      {[0, 1, 2, 3].map(value => (
        <span key={value}>{tickFormatter(value)}</span>
      ))}
    </div>
  ),
  Scatter: ({ data, shape, children }: any) => (
    <div data-testid="scatter">{children}</div>
  ),
  Cell: ({ key, width, height }: any) => (
    <div data-testid={`cell-${key}`} style={{ width, height }} />
  ),
  Tooltip: ({ content }: any) => {
    const mockPayload = {
      active: true,
      payload: [{
        payload: {
          dayName: 'Monday',
          timeBlock: 'Morning (6-11)',
          value: 5
        }
      }]
    };
    return (
      <div data-testid="tooltip">
        {content(mockPayload)}
      </div>
    );
  }
}));

describe('EmotionHeatmap', () => {
  const today = new Date();
  const mockEntries: Entry[] = [
    {
      id: '1',
      userId: 'test-user',
      emotion: 'HAPPY',
      location: 'HOME',
      timestamp: today.toISOString(),
      date: format(today, 'yyyy-MM-dd'),
      description: 'Morning entry',
      summary: 'Morning entry',
      action: 'log',
      isFavorite: false
    },
    {
      id: '2',
      userId: 'test-user',
      emotion: 'SAD',
      location: 'WORK',
      timestamp: subDays(today, 1).toISOString(),
      date: format(subDays(today, 1), 'yyyy-MM-dd'),
      description: 'Afternoon entry',
      summary: 'Afternoon entry',
      action: 'log',
      isFavorite: false
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the heatmap container', () => {
    render(<EmotionHeatmap entries={mockEntries} />);
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument();
    expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
    expect(screen.getByTestId('x-axis')).toBeInTheDocument();
    expect(screen.getByTestId('y-axis')).toBeInTheDocument();
    expect(screen.getByTestId('scatter')).toBeInTheDocument();
  });

  it('displays day labels correctly', () => {
    render(<EmotionHeatmap entries={mockEntries} />);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const xAxis = screen.getByTestId('x-axis');
    days.forEach(day => {
      expect(xAxis).toHaveTextContent(day);
    });
  });

  it('displays time blocks correctly', () => {
    render(<EmotionHeatmap entries={mockEntries} />);
    const timeBlocks = [
      'Night (0-5)',
      'Morning (6-11)',
      'Afternoon (12-17)',
      'Evening (18-23)'
    ];
    const yAxis = screen.getByTestId('y-axis');
    timeBlocks.forEach(block => {
      expect(yAxis).toHaveTextContent(block);
    });
  });

  it('handles empty entries gracefully', () => {
    render(<EmotionHeatmap entries={[]} />);
    expect(screen.getByText('No entries yet to display in the heatmap')).toBeInTheDocument();
  });

  it('processes entries into correct time blocks', () => {
    const morningEntry: Entry = {
      id: '1',
      userId: 'test-user',
      emotion: 'HAPPY',
      location: 'HOME',
      timestamp: format(today.setHours(9, 0, 0, 0), "yyyy-MM-dd'T'HH:mm:ss'Z'"),
      date: format(today, 'yyyy-MM-dd'),
      description: 'Morning entry',
      summary: 'Morning entry',
      action: 'log',
      isFavorite: false
    };
    
    const afternoonEntry: Entry = {
      id: '2',
      userId: 'test-user',
      emotion: 'SAD',
      location: 'WORK',
      timestamp: format(today.setHours(14, 0, 0, 0), "yyyy-MM-dd'T'HH:mm:ss'Z'"),
      date: format(today, 'yyyy-MM-dd'),
      description: 'Afternoon entry',
      summary: 'Afternoon entry',
      action: 'log',
      isFavorite: false
    };
    
    render(<EmotionHeatmap entries={[morningEntry, afternoonEntry]} />);
    expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
    expect(screen.getByTestId('scatter')).toBeInTheDocument();
  });

  it('updates when entries change', () => {
    const { rerender } = render(<EmotionHeatmap entries={mockEntries} />);
    
    const newEntries: Entry[] = [
      ...mockEntries,
      {
        id: '3',
        userId: 'test-user',
        emotion: 'HAPPY',
        location: 'HOME',
        timestamp: format(today.setHours(20, 0, 0, 0), "yyyy-MM-dd'T'HH:mm:ss'Z'"),
        date: format(today, 'yyyy-MM-dd'),
        description: 'Evening entry',
        summary: 'Evening entry',
        action: 'log',
        isFavorite: false
      }
    ];
    
    rerender(<EmotionHeatmap entries={newEntries} />);
    expect(screen.getByTestId('scatter-chart')).toBeInTheDocument();
    expect(screen.getByTestId('scatter')).toBeInTheDocument();
  });

  it('renders tooltip with correct content', () => {
    render(<EmotionHeatmap entries={mockEntries} />);
    const tooltip = screen.getByTestId('tooltip');
    expect(tooltip).toBeInTheDocument();
    expect(tooltip).toHaveTextContent('Monday');
    expect(tooltip).toHaveTextContent('Morning (6-11)');
    expect(tooltip).toHaveTextContent('5 entries');
  });
}); 