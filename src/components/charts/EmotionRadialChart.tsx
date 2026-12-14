import { ResponsiveContainer, RadialBarChart, RadialBar, Legend, Tooltip } from 'recharts';

interface EmotionData {
  name: string;
  displayName: string;
  count: number;
  color: string;
}

interface EmotionRadialChartProps {
  data: EmotionData[];
  totalEntries: number;
}

export default function EmotionRadialChart({ data, totalEntries }: EmotionRadialChartProps) {
  // Transform data for the radial chart
  const chartData = data.map((emotion, index) => ({
    name: emotion.displayName,
    value: emotion.count,
    fill: emotion.color,
    // Gradually decrease the radius to create a spiral effect
    outerRadius: `${85 - (index * 7)}%`
  })).reverse(); // Reverse to show highest count on the outside

  return (
    <div>
      {/* Responsive chart container: max-width 350px, center, fixed height */}
      <div
        className="mx-auto block"
        style={{ maxWidth: 350 }}
        data-testid="chart-container"
      >
        <div className="h-[220px] sm:h-[300px]" data-testid="radial-chart-height">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="30%"
              outerRadius="100%"
              data={chartData}
              startAngle={90}
              endAngle={-270}
            >
              <RadialBar
                background
                dataKey="value"
                cornerRadius={15}
                label={{ 
                  position: 'insideStart',
                  fill: '#fff',
                  fontSize: 12
                }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    const percentage = ((data.value / totalEntries) * 100).toFixed(1);
                    return (
                      <div className="bg-white dark:bg-gray-900 p-2 shadow-lg rounded-lg border text-sm">
                        <strong>{data.name}</strong>
                        <br />
                        {data.value} entries ({percentage}%)
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>
      </div>
      {/* Responsive legend grid: centered, uniform width items */}
      <div className="mt-4 inline-grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mx-auto w-fit" data-testid="emotion-legend-grid">
        {data.map(emotion => (
          <div 
            key={emotion.name} 
            className="flex items-center p-2 rounded-lg border w-36"
            style={{ borderColor: emotion.color }}
            data-testid={`emotion-${emotion.name}`}
          >
            <div 
              className="w-3 h-3 rounded-full mr-2" 
              style={{ backgroundColor: emotion.color }}
              data-testid={`emotion-dot-${emotion.name}`}
            />
            <span className="text-sm flex-1">{emotion.displayName}</span>
            <span className="text-sm font-medium ml-2">{emotion.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
} 