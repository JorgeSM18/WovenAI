import { View } from 'react-native';

import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type StatCardProps = {
  label: string;
  value: string;
  className?: string;
};

/** A labelled figure on its own line (e.g. Prendas en tu armario / 142). */
export function StatCard({ label, value, className }: StatCardProps) {
  return (
    <View
      className={cn(
        'flex-row items-baseline justify-between gap-sm border-t border-outline-variant pt-sm',
        className,
      )}
    >
      <Text variant="body-md" className="flex-1 text-on-surface-variant">
        {label}
      </Text>
      <Text variant="headline-md" className="text-on-surface">
        {value}
      </Text>
    </View>
  );
}
