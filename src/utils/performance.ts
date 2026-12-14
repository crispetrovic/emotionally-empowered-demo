/**
 * Performance utility functions for measuring and logging performance metrics
 * Used to track loading times and performance improvements
 */

// Performance measurement class to track loading times
export class PerformanceTracker {
  private startTime: number;
  private markerName: string;
  private enabled: boolean;
  private logEnabled: boolean;

  constructor(markerName: string, enabled: boolean = true, logEnabled: boolean = false) {
    this.startTime = performance.now();
    this.markerName = markerName;
    this.enabled = enabled;
    this.logEnabled = logEnabled;
    
    if (this.enabled && this.logEnabled) {
      console.log(`[Performance] 📊 Started measuring: ${this.markerName}`);
    }
  }

  /**
   * Mark a specific point in time with a label
   */
  mark(label: string): void {
    if (!this.enabled) return;
    
    const elapsed = performance.now() - this.startTime;
    
    if (this.logEnabled) {
      console.log(`[Performance] ⏱️ ${this.markerName} - ${label}: ${elapsed.toFixed(2)}ms`);
    }
  }

  /**
   * End the performance measurement and return the total elapsed time
   */
  end(): number {
    const endTime = performance.now();
    const elapsed = endTime - this.startTime;
    
    if (this.enabled && this.logEnabled) {
      console.log(`[Performance] 🏁 ${this.markerName} - Total: ${elapsed.toFixed(2)}ms`);
    }
    
    return elapsed;
  }
}

/**
 * Create a new performance tracker
 */
export function trackPerformance(name: string, enabled: boolean = true, logEnabled: boolean = false): PerformanceTracker {
  return new PerformanceTracker(name, enabled, logEnabled);
} 