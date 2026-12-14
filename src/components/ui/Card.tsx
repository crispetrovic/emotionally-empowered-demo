'use client';

import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export default function Card({ children, className, ...props }: CardProps) {
  return (
    <div 
      className={cn(
        "bg-white dark:bg-dark-card shadow-sm dark:shadow-md rounded-lg p-6 theme-transition dark:border dark:border-dark-border",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
