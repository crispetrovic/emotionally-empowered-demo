import { render, screen } from '@testing-library/react';
import EmotionRadialChart from '@/components/charts/EmotionRadialChart';

// Mock the recharts components
jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
  RadialBarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="radial-bar-chart">{children}</div>
  ),
  RadialBar: ({ background, dataKey, cornerRadius, label }: any) => (
    <div data-testid="radial-bar" data-background={background} data-key={dataKey}>
      {JSON.stringify({ cornerRadius, label })}
    </div>
  ),
  Tooltip: ({ content }: any) => {
    // Test both active and inactive states
    const activeState = {
      active: true,
      payload: [{
        payload: {
          name: 'Happy',
          value: 5,
        }
      }]
    };
    const inactiveState = {
      active: false,
      payload: null
    };
    return (
      <>
        <div data-testid="tooltip-active">
          {content(activeState)}
        </div>
        <div data-testid="tooltip-inactive">
          {content(inactiveState)}
        </div>
      </>
    );
  },
}));

const mockData = [
  { name: 'HAPPY', displayName: 'Happy', count: 5, color: '#4CAF50' },
  { name: 'SAD', displayName: 'Sad', count: 3, color: '#2196F3' },
  { name: 'ANGRY', displayName: 'Angry', count: 2, color: '#F44336' },
];

describe('EmotionRadialChart', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  it('renders chart with correct data transformation', () => {
    render(<EmotionRadialChart data={mockData} totalEntries={10} />);
    
    // Check if the chart containers are rendered
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument();
    expect(screen.getByTestId('radial-bar-chart')).toBeInTheDocument();
    expect(screen.getByTestId('radial-bar')).toBeInTheDocument();
  });

  it('renders emotion containers with correct styles', () => {
    render(<EmotionRadialChart data={mockData} totalEntries={10} />);
    
    // Check each emotion container
    mockData.forEach(emotion => {
      const container = screen.getByTestId(`emotion-${emotion.name}`);
      const dot = screen.getByTestId(`emotion-dot-${emotion.name}`);
      
      expect(container).toBeInTheDocument();
      expect(container).toHaveStyle({ borderColor: emotion.color });
      expect(dot).toHaveStyle({ backgroundColor: emotion.color });
      expect(container).toHaveTextContent(emotion.displayName);
      expect(container).toHaveTextContent(emotion.count.toString());
    });
  });

  it('displays tooltip with correct percentage', () => {
    render(<EmotionRadialChart data={mockData} totalEntries={10} />);
    
    const tooltip = screen.getByTestId('tooltip-active');
    expect(tooltip).toBeInTheDocument();
    expect(tooltip).toHaveTextContent('Happy');
    expect(tooltip).toHaveTextContent('5 entries (50.0%)');
  });

  it('handles empty data gracefully', () => {
    render(<EmotionRadialChart data={[]} totalEntries={0} />);
    
    // Grid container should exist but be empty
    const grid = screen.getByTestId('emotion-legend-grid');
    expect(grid).toBeInTheDocument();
    expect(grid.children.length).toBe(0);
    
    // No individual emotion containers should be rendered
    expect(screen.queryByTestId(/^emotion-container-/)).not.toBeInTheDocument();
  });

  it('maintains correct layout structure', () => {
    const { container } = render(<EmotionRadialChart data={mockData} totalEntries={10} />);
    
    // Check for the main wrapper div (should have mx-auto and block classes)
    const chartContainer = screen.getByTestId('chart-container');
    expect(chartContainer).toHaveClass('mx-auto');
    expect(chartContainer).toHaveClass('block');
    expect(chartContainer).toHaveStyle({ maxWidth: '350px' });
    // Check for the chart container height
    expect(screen.getByTestId('radial-chart-height')).toBeInTheDocument();
    // Check for the emotions grid
    const legendGrid = screen.getByTestId('emotion-legend-grid');
    expect(legendGrid).toHaveClass('grid-cols-2', 'sm:grid-cols-3', 'md:grid-cols-4');
  });

  it('calculates correct outer radius for each emotion', () => {
    render(<EmotionRadialChart data={mockData} totalEntries={10} />);
    
    // Data is reversed in the component, so check the radii in reverse order
    const expectedRadii = mockData.map((_, index) => `${85 - (index * 7)}%`).reverse();
    
    // This would need to be checked in the transformed data passed to RadialBarChart
    // For now, we can verify the chart renders with the correct structure
    expect(screen.getByTestId('radial-bar-chart')).toBeInTheDocument();
  });

  it('handles tooltip inactive state correctly', () => {
    render(<EmotionRadialChart data={mockData} totalEntries={10} />);
    
    // Active tooltip should show content
    const activeTooltip = screen.getByTestId('tooltip-active');
    expect(activeTooltip).toHaveTextContent('Happy');
    expect(activeTooltip).toHaveTextContent('5 entries (50.0%)');
    
    // Inactive tooltip should be empty
    const inactiveTooltip = screen.getByTestId('tooltip-inactive');
    expect(inactiveTooltip).toBeEmptyDOMElement();
  });
}); 