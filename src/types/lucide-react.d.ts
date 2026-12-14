declare module 'lucide-react' {
  import { ComponentType, SVGProps } from 'react';

  export interface LucideProps extends SVGProps<SVGSVGElement> {
    size?: number | string;
    absoluteStrokeWidth?: boolean;
  }

  export const LockIcon: ComponentType<LucideProps>;
  export const CheckIcon: ComponentType<LucideProps>;
} 