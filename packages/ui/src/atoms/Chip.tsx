import type { ReactNode } from 'react';
import { Pressable, type PressableProps } from 'react-native';

import { cn } from '../utils/cn';
import { Text } from './Text';
import { toggleState } from '../utils/toggleState';

export type ChipProps = Omit<PressableProps, 'children'> & {
  label: string;
  selected?: boolean;
  /** `tab`: plain text with an underline, to switch between sets of content. */
  variant?: 'pill' | 'tab';
  /** Optional element before the label (e.g. a color dot). */
  leading?: ReactNode;
  className?: string;
};

/** Filter/selection chip, or a text tab. */
export function Chip({
  label,
  selected,
  variant = 'pill',
  leading,
  className,
  disabled,
  ...props
}: ChipProps) {
  const tab = variant === 'tab';
  return (
    <Pressable
      accessibilityRole="button"
      {...toggleState(selected)}
      disabled={disabled}
      className={cn(
        'min-h-touch-target-min flex-row items-center justify-center gap-xs active:opacity-70 web:transition-colors',
        tab ? 'min-w-touch-target-min border-b-2' : 'rounded-full px-sm',
        tab && (selected ? 'border-primary' : 'border-transparent'),
        !tab &&
          (selected ? 'bg-primary' : 'bg-surface-container web:hover:bg-surface-container-highest'),
        disabled && 'opacity-40',
        className,
      )}
      {...props}
    >
      {leading}
      <Text
        variant={tab ? 'label-md' : 'label-sm'}
        numberOfLines={1}
        className={
          selected ? (tab ? 'text-primary' : 'text-on-primary') : 'text-on-surface-variant'
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
