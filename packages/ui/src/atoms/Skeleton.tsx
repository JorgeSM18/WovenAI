import { View, type ViewProps } from 'react-native';

import { cn } from '../utils/cn';

export type SkeletonProps = ViewProps & {
  className?: string;
};

/** Loading placeholder, hidden from assistive tech. It pulses on the web only: on mobile
 *  that still needs reanimated wiring. */
export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn(
        'rounded-lg bg-surface-container web:animate-pulse web:motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  );
}
