import { useState, useEffect } from 'react';
import { useEmotions } from '@/hooks/useEmotions';
import { parseISO, format, getHours } from 'date-fns';
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Rectangle,
  ScatterChart,
  Scatter,
  Cell
} from 'recharts';

// Define time blocks for the y-axis
const timeBlocks = [
  { label: 'Night (0-5)', start: 0, end: 5, index: 0 },
  { label: 'Morning (6-11)', start: 6, end: 11, index: 1 },
  { label: 'Afternoon (12-17)', start: 12, end: 17, index: 2 },
  { label: 'Evening (18-23)', start: 18, end: 23, index: 3 }
];

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface HeatmapPoint {
  x: number;
  y: number;
  value: number;
  dayName: string;
  timeBlock: string;
}

interface Entry {
  timestamp: string;
  emotion: string;
  // Add other fields as needed
}

interface EmotionHeatmapProps {
  entries: Entry[];
}

function useIsMobile(breakpoint = 640) {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < breakpoint);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [breakpoint]);
  return isMobile;
}

export default function EmotionHeatmap({ entries }: EmotionHeatmapProps) {
  const { emotions } = useEmotions();
  const [heatmapData, setHeatmapData] = useState<HeatmapPoint[]>([]);
  const [maxValue, setMaxValue] = useState(0);
  const isMobile = useIsMobile();
  const isDarkMode = typeof window !== 'undefined' && document.documentElement.classList.contains('dark');

  useEffect(() => {
    if (!entries.length) return;

    // Initialize data structure with 0s
    const data: HeatmapPoint[] = [];
    const countMap: Record<string, number> = {};

    // Process entries
    entries.forEach(entry => {
      const date = parseISO(entry.timestamp);
      const hour = getHours(date);
      const dayIndex = date.getDay(); // 0-6
      
      // Find which time block this hour belongs to
      const timeBlock = timeBlocks.find(
        block => hour >= block.start && hour <= block.end
      );

      if (timeBlock) {
        const key = `${dayIndex}-${timeBlock.index}`;
        countMap[key] = (countMap[key] || 0) + 1;
      }
    });

    // Convert counts to data points
    daysOfWeek.forEach((day, dayIndex) => {
      timeBlocks.forEach(block => {
        const key = `${dayIndex}-${block.index}`;
        const value = countMap[key] || 0;
        data.push({
          x: dayIndex,
          y: block.index,
          value,
          dayName: day,
          timeBlock: block.label
        });
      });
    });

    setMaxValue(Math.max(...Object.values(countMap)));
    setHeatmapData(data);
  }, [entries]);

  if (!entries.length) {
    return (
      <div className="text-center text-gray-500 py-8">
        No entries yet to display in the heatmap
      </div>
    );
  }

  const getColor = (value: number) => {
    const opacity = value / maxValue;
    return `rgba(107, 70, 193, ${opacity})`; // Using our theme purple
  };

  const renderCell = (props: any) => {
    const { x, y, width, height, value } = props;
    // Add padding to create space between cells
    const padding = isMobile ? 2 : 4;
    const adjustedWidth = width - (padding * 2);
    const adjustedHeight = height - (padding * 2);
    const adjustedX = x + padding;
    const adjustedY = y + padding;

    return (
      <g>
        <rect
          x={adjustedX}
          y={adjustedY}
          width={adjustedWidth}
          height={adjustedHeight}
          fill={getColor(value)}
          rx={4}
          ry={4}
        />
        {value > 0 && (
          <text
            x={adjustedX + adjustedWidth / 2}
            y={adjustedY + adjustedHeight / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={isDarkMode ? 'white' : (value / maxValue > 0.5 ? 'white' : 'black')}
            fontSize={12}
          >
            {value}
          </text>
        )}
      </g>
    );
  };

  return (
    <div className={isMobile ? "w-[320px] h-[400px] mt-4 mx-auto" : "w-full h-[400px] mt-4"}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart
          margin={isMobile ? { top: 20, right: 24, bottom: 40, left: 12 } : { top: 20, right: 24, bottom: 40, left: 24 }}
        >
          <XAxis
            type="number"
            dataKey="x"
            domain={[0, 6]}
            tickCount={7}
            tick={{ fontSize: 12, fill: isDarkMode ? 'white' : '#6b7280' }}
            tickFormatter={(value) => daysOfWeek[value]?.substring(0, 3) || ''}
          />
          <YAxis
            type="number"
            dataKey="y"
            domain={[-0.5, 3]}
            ticks={[0, 1, 2, 3]}
            tick={{ fontSize: 12, fill: isDarkMode ? 'white' : '#6b7280' }}
            tickFormatter={(value) => timeBlocks[value]?.label || ''}
            width={isMobile ? 48 : 90}
            dx={isMobile ? -2 : 0}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload as HeatmapPoint;
                return (
                  <div className={`p-3 shadow-lg rounded-lg border text-sm ${
                    isDarkMode 
                      ? 'bg-gray-900 text-gray-100 border-gray-700' 
                      : 'bg-white text-gray-800 border-gray-200'
                  }`}>
                    <div className="font-bold mb-1">{data.dayName}</div>
                    <div className="text-sm">{data.timeBlock}</div>
                    <div className={`mt-1 font-medium ${
                      isDarkMode 
                        ? 'text-purple-200' 
                        : 'text-purple-600'
                    }`}>
                      {data.value} {data.value === 1 ? 'entry' : 'entries'}
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Scatter data={heatmapData} shape={renderCell}>
            {heatmapData.map((entry, index) => (
              <Cell
                key={index}
                width={40}
                height={40}
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
} 