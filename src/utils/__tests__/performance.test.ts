/**
 * @jest-environment jsdom
 */

import { PerformanceTracker, trackPerformance } from '../performance';

// Mock console.log to avoid cluttering test output
const originalConsoleLog = console.log;
beforeAll(() => {
  console.log = jest.fn();
});

afterAll(() => {
  console.log = originalConsoleLog;
});

describe('Performance Utility', () => {
  let originalPerformanceNow: () => number;
  let mockTimestamp = 0;

  beforeAll(() => {
    // Store the original implementation
    originalPerformanceNow = performance.now;
    
    // Mock performance.now() to return controlled values
    performance.now = jest.fn().mockImplementation(() => {
      return mockTimestamp;
    });
  });

  afterAll(() => {
    // Restore original implementation
    performance.now = originalPerformanceNow;
  });

  beforeEach(() => {
    mockTimestamp = 1000;
    jest.clearAllMocks();
  });

  test('trackPerformance should create a new performance tracker', () => {
    const tracker = trackPerformance('TestTracker');
    expect(tracker).toBeInstanceOf(PerformanceTracker);
  });

  test('PerformanceTracker should log start message when enabled', () => {
    const tracker = new PerformanceTracker('TestTracker', true, true);
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Started measuring: TestTracker'));
  });

  test('PerformanceTracker should not log when disabled', () => {
    const tracker = new PerformanceTracker('TestTracker', false, true);
    tracker.mark('Test mark');
    tracker.end();
    expect(console.log).not.toHaveBeenCalled();
  });

  test('PerformanceTracker should mark time points with elapsed time', () => {
    const tracker = new PerformanceTracker('TestTracker', true, true);
    
    // Advance time by 50ms
    mockTimestamp += 50;
    
    tracker.mark('First mark');
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('TestTracker - First mark: 50.00ms'));
    
    // Advance time by another 100ms
    mockTimestamp += 100;
    
    tracker.mark('Second mark');
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('TestTracker - Second mark: 150.00ms'));
  });

  test('PerformanceTracker.end() should return elapsed time', () => {
    const tracker = new PerformanceTracker('TestTracker', true, true);
    
    // Advance time by 200ms
    mockTimestamp += 200;
    
    const elapsed = tracker.end();
    expect(elapsed).toBe(200);
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('TestTracker - Total: 200.00ms'));
  });
}); 