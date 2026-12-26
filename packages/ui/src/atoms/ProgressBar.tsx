import { View } from 'react-native';

import { cn } from '../utils/cn';

export type ProgressBarProps = {
  /** What it measures, for screen readers. */
  label: string;
  /** Progress from 0 to 100. */
  value: number;
  className?: string;
};

/** Determinate progress bar. */
export function ProgressBar({ label, value, className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View
      accessibilityRole="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={cn(
        'h-1 w-full overflow-hidden rounded-full bg-surface-container-highest',
        className,
      )}
    >
      <View className="h-full rounded-full bg-tertiary" style={{ width: `${clamped}%` }} />
    </View>
  );
}
