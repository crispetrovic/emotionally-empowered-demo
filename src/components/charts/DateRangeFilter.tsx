import { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { subDays } from 'date-fns';

// Add custom styles for the date picker
const customDatePickerStyles = `
  .react-datepicker__day--selected,
  .react-datepicker__day--in-range,
  .react-datepicker__day--keyboard-selected,
  .react-datepicker__day--in-selecting-range:not(.react-datepicker__day--in-range),
  .react-datepicker__day--in-range:not(.react-datepicker__day--selected) {
    background-color: rgb(107, 70, 193) !important; /* purple-700 */
    color: white !important;
  }
  
  .react-datepicker__day:hover {
    background-color: #ddd6fe !important; /* purple-200 */
  }
  
  .react-datepicker__header {
    background-color: #f5f3ff !important; /* purple-50 */
    border-bottom: 1px solid #e9d5ff !important; /* purple-200 */
  }
  
  .react-datepicker__current-month {
    color: rgb(107, 70, 193) !important; /* purple-700 */
  }
  
  .react-datepicker__navigation:hover *::before {
    border-color: rgb(107, 70, 193) !important; /* purple-700 */
  }

  /* Dark mode styles */
  .dark .react-datepicker {
    background-color: #282838 !important;
    border-color: #374151 !important;
  }
  
  .dark .react-datepicker__header {
    background-color: #332d4d !important; /* dark purple */
    border-bottom: 1px solid #4B5563 !important;
  }
  
  .dark .react-datepicker__current-month,
  .dark .react-datepicker__day-name {
    color: #f3f4f6 !important; /* light gray text */
  }
  
  .dark .react-datepicker__day {
    color: #f3f4f6 !important;
  }
  
  .dark .react-datepicker__day:hover {
    background-color: #44355B !important; /* darker purple */
  }
  
  .dark .react-datepicker__day--outside-month {
    color: #6B7280 !important; /* gray-500 */
  }
`;

interface DateRangeFilterProps {
  onDateChange: (startDate: Date | null, endDate: Date | null) => void;
  startDate: Date | null;
  endDate: Date | null;
  onReset: () => void;
  resetKey?: number;
  resetButtonText?: string;
}

type DateRange = '7days' | '30days' | '90days';

export default function DateRangeFilter({ 
  onDateChange, 
  startDate: initialStartDate, 
  endDate: initialEndDate,
  onReset,
  resetKey = 0,
  resetButtonText = 'Reset'
}: DateRangeFilterProps) {
  const [dateRange, setDateRange] = useState<DateRange>('30days');
  const [startDate, setStartDate] = useState<Date | null>(initialStartDate || subDays(new Date(), 30));
  const [endDate, setEndDate] = useState<Date | null>(initialEndDate || new Date());

  // Reset state when resetKey changes
  useEffect(() => {
    if (resetKey > 0) {
      setDateRange('30days');
      const newStartDate = subDays(new Date(), 30);
      const newEndDate = new Date();
      setStartDate(newStartDate);
      setEndDate(newEndDate);
    }
  }, [resetKey]);

  // Add style tag to the document only once and remove on unmount
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const styleId = 'datepicker-custom-styles';
      let styleTag = document.getElementById(styleId) as HTMLStyleElement;
      
      if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = styleId;
        styleTag.innerHTML = customDatePickerStyles;
        document.head.appendChild(styleTag);
      }
      
      // Cleanup function to remove style tag on component unmount
      return () => {
        // Only remove the style if no other DateRangeFilter components are active
        // For now, we'll leave the styles in place to avoid disrupting other instances
      };
    }
  }, []);

  const handleRangeChange = (range: DateRange) => {
    setDateRange(range);

    let newStartDate: Date | null = null;
    let newEndDate: Date | null = new Date();

    switch (range) {
      case '7days':
        newStartDate = subDays(new Date(), 7);
        break;
      case '30days':
        newStartDate = subDays(new Date(), 30);
        break;
      case '90days':
        newStartDate = subDays(new Date(), 90);
        break;
    }

    setStartDate(newStartDate);
    setEndDate(newEndDate);
    onDateChange(newStartDate, newEndDate);
  };

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-white dark:bg-dark-card rounded-lg shadow-sm dark:shadow-md theme-transition w-full" role="group" aria-label="Date range filter">
      <div className="inline-flex flex-wrap gap-2 items-center">
        <button
          onClick={() => handleRangeChange('7days')}
          className={`px-3 py-1 rounded-full text-sm theme-transition ${
            dateRange === '7days'
              ? 'bg-purple-100 dark:bg-purple-900/70 text-purple-700 dark:text-purple-300 border-2 border-purple-200 dark:border-purple-700'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
        >
          7 Days
        </button>
        <button
          onClick={() => handleRangeChange('30days')}
          className={`px-3 py-1 rounded-full text-sm theme-transition ${
            dateRange === '30days'
              ? 'bg-purple-100 dark:bg-purple-900/70 text-purple-700 dark:text-purple-300 border-2 border-purple-200 dark:border-purple-700'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
        >
          30 Days
        </button>
        <button
          onClick={() => handleRangeChange('90days')}
          className={`px-3 py-1 rounded-full text-sm theme-transition ${
            dateRange === '90days'
              ? 'bg-purple-100 dark:bg-purple-900/70 text-purple-700 dark:text-purple-300 border-2 border-purple-200 dark:border-purple-700'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
        >
          90 Days
        </button>
        <button
          data-testid="reset-filters-button"
          onClick={onReset}
          className="px-3 py-1 rounded-full text-sm bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 theme-transition"
        >
          {resetButtonText}
        </button>
      </div>
    </div>
  );
} 