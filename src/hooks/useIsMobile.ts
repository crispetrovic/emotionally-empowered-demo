import { useWindowSize } from './useWindowSize';

export function useIsMobile(breakpoint = 768): boolean {
  const { width } = useWindowSize();
  return width <= breakpoint;
} 