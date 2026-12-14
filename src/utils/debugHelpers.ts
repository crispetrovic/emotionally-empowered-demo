// [2024-06-10] Debugging utilities for tracing component rendering and imports
import React from 'react';

/**
 * Log details about a component's props and state
 * @param componentName Name of the component for identification
 * @param props The component's props
 * @param additionalInfo Any additional information to log
 */
export function traceComponentRender(
  componentName: string,
  props: Record<string, unknown> = {},
  additionalInfo: Record<string, unknown> = {}
) {
  const timestamp = new Date().toISOString();
  const propsToLog = { ...props };
  
  // Don't log children as they can be complex structures
  if ('children' in propsToLog) {
    propsToLog.children = typeof propsToLog.children === 'function' 
      ? '[Function]' 
      : `[${typeof propsToLog.children}]`;
  }
  
  // Log event handlers as '[Function]' to clean up output
  Object.keys(propsToLog).forEach(key => {
    if (typeof propsToLog[key] === 'function') {
      propsToLog[key] = '[Function]';
    }
  });
  
  console.log(`[${timestamp}] 🔍 RENDER: ${componentName}`, {
    props: propsToLog,
    ...additionalInfo
  });
}

/**
 * Log information about an imported module
 * @param moduleName Name of the module
 * @param moduleObject The imported module
 */
export function traceModuleImport(moduleName: string, moduleObject: unknown) {
  const timestamp = new Date().toISOString();
  
  console.log(`[${timestamp}] 📦 IMPORT: ${moduleName}`, {
    defined: moduleObject !== undefined && moduleObject !== null,
    type: typeof moduleObject,
    isObject: typeof moduleObject === 'object',
    exports: typeof moduleObject === 'object' ? Object.keys(moduleObject || {}) : 'N/A',
    prototype: typeof moduleObject === 'function' ? Object.keys(moduleObject.prototype || {}) : 'N/A'
  });
}

/**
 * Create a wrapper component that logs rendering information
 * @param WrappedComponent The component to wrap
 * @param componentName Optional name for the component
 */
export function withRenderTracing<P extends object>(
  WrappedComponent: React.ComponentType<P>, 
  componentName?: string
): React.FC<P> {
  const displayName = componentName || WrappedComponent.displayName || WrappedComponent.name || 'Unknown';
  
  const TracingComponent: React.FC<P> = (props) => {
    console.log(`[${new Date().toISOString()}] ⚛️ BEFORE RENDER: ${displayName}`);
    
    try {
      const result = React.createElement(WrappedComponent, props);
      console.log(`[${new Date().toISOString()}] ✅ AFTER RENDER: ${displayName} (success)`);
      return result;
    } catch (error) {
      console.error(`[${new Date().toISOString()}] ❌ RENDER ERROR: ${displayName}`, error);
      return React.createElement('div', null, `Error rendering ${displayName}: ${String(error)}`);
    }
  };
  
  TracingComponent.displayName = `TracingWrapper(${displayName})`;
  return TracingComponent;
}

/**
 * Log component hierarchy information
 * @param componentName Current component name
 * @param parentName Optional parent component name
 */
export function traceComponentHierarchy(componentName: string, parentName?: string) {
  console.log(`[${new Date().toISOString()}] 🌳 HIERARCHY: ${componentName}${parentName ? ` (child of ${parentName})` : ''}`);
}

/**
 * Create a typed error boundary component for catching render errors
 */
export function createDebugErrorBoundary(name: string) {
  return class DebugErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean; error: Error | null }
  > {
    constructor(props: { children: React.ReactNode }) {
      super(props);
      this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error) {
      return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
      console.error(`[${new Date().toISOString()}] 🚨 ERROR BOUNDARY (${name}):`, error, errorInfo);
    }

    render() {
      if (this.state.hasError) {
        return React.createElement(
          'div', 
          { className: "p-4 bg-red-50 border border-red-200 rounded-md" },
          React.createElement('h3', { className: "text-red-800 font-semibold" }, `${name} Error`),
          React.createElement('p', { className: "text-red-700" }, this.state.error?.message || 'Unknown error'),
          React.createElement(
            'button', 
            { 
              className: "mt-2 px-2 py-1 bg-red-100 text-red-800 rounded hover:bg-red-200",
              onClick: () => this.setState({ hasError: false, error: null })
            }, 
            'Try Again'
          )
        );
      }

      return this.props.children;
    }
  };
} 