'use client';

/**
 * ThemeContext - Manages light/dark theme for the application
 * 
 * IMPORTANT: Server-Side Rendering Notes
 * - When using this context in components, always:
 *   1. Wrap useTheme() calls in try/catch blocks to handle cases where the provider isn't available
 *   2. Use the 'mounted' state pattern to prevent hydration mismatches
 *   3. Provide fallback behavior when the ThemeProvider isn't available
 * 
 * See ThemeToggle.tsx for an example of how to safely use this context.
 * 
 * [2025-01-05] Fixed SSR/hydration issues by providing default context during SSR instead of
 * rendering children without context, which was causing "useTheme must be used within a ThemeProvider" 
 * errors in production when components tried to access theme context before ThemeProvider was mounted.
 */

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    // Add a no-transition class to prevent flashing during theme changes
    document.documentElement.classList.add('no-theme-transition');
    
    // Get saved theme from localStorage
    const savedTheme = localStorage.getItem('theme') as Theme | null;
    
    if (savedTheme) {
      setTheme(savedTheme);
      // Apply theme class immediately to prevent flash
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } else {
      // Check system preference if no saved theme
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setTheme(prefersDark ? 'dark' : 'light');
      // Apply theme class immediately
      if (prefersDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
    
    // Remove the no-transition class after a short delay to re-enable transitions
    setTimeout(() => {
      document.documentElement.classList.remove('no-theme-transition');
      setMounted(true);
    }, 100);
  }, []);

  // Apply theme class to document
  useEffect(() => {
    if (!mounted) return;
    
    const root = document.documentElement;
    
    // Add no-transition class to prevent flash
    root.classList.add('no-theme-transition');
    
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    
    // Save theme preference to localStorage
    localStorage.setItem('theme', theme);
    
    // Remove no-transition class after a short delay
    setTimeout(() => {
      root.classList.remove('no-theme-transition');
    }, 100);
  }, [theme, mounted]);

  // Toggle between light and dark themes
  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Context value
  const value = {
    theme,
    toggleTheme,
    setTheme
  };

  // Provide a default context during SSR to prevent "useTheme must be used within a ThemeProvider" errors
  // This prevents hydration mismatches while ensuring components can safely access theme context
  if (!mounted) {
    const defaultValue = {
      theme: 'light' as Theme,
      toggleTheme: () => {},
      setTheme: () => {}
    };
    
    return (
      <ThemeContext.Provider value={defaultValue}>
        {children}
      </ThemeContext.Provider>
    );
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// Custom hook to use the theme context
export function useTheme() {
  const context = useContext(ThemeContext);
  
  if (context === undefined) {
    // [2025-01-05] Instead of throwing an error, provide a fallback context for SSR compatibility
    // This prevents the "useTheme must be used within a ThemeProvider" error during SSR/hydration
    if (process.env.NODE_ENV === 'development') {
      console.warn('useTheme called outside of ThemeProvider, using fallback context');
    }
    return {
      theme: 'light' as Theme,
      toggleTheme: () => {},
      setTheme: () => {}
    };
  }
  
  return context;
} 