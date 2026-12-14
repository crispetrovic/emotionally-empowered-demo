import React from 'react';
import { LockIcon, CheckIcon, type LucideProps } from 'lucide-react';

// [2024-06-09] Enhanced diagnostics logging to identify undefined component error
console.log('Icons.tsx module loading - module path:', __filename);
console.log('LockIcon available:', !!LockIcon, 'CheckIcon available:', !!CheckIcon);

// Log component references before creating the Icons object
console.log('Before Icons creation - React.forwardRef available:', !!React.forwardRef);

export const Icons = {
  LockClosed: React.forwardRef<SVGSVGElement, LucideProps>((props, ref) => {
    console.log('Rendering LockClosed icon with props:', props);
    return <LockIcon ref={ref} {...props} />;
  }),
  Check: React.forwardRef<SVGSVGElement, LucideProps>((props, ref) => {
    console.log('Rendering Check icon with props:', props);
    return <CheckIcon ref={ref} {...props} />;
  })
};

// Log the created Icons object to verify its structure
console.log('Icons object created with keys:', Object.keys(Icons));
console.log('Icons.LockClosed available:', !!Icons.LockClosed);
console.log('Icons.Check available:', !!Icons.Check);

// Add display names to help with debugging
Icons.LockClosed.displayName = 'Icons.LockClosed';
Icons.Check.displayName = 'Icons.Check';

// Export default for compatibility
export default Icons; 