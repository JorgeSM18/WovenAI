import { Pressable, type PressableProps } from 'react-native';

import { cn } from '../utils/cn';
import { Text } from './Text';

const CONTAINER = {
  primary: 'bg-primary px-gutter web:hover:opacity-90',
  secondary: 'border border-outline-variant px-gutter web:hover:bg-surface-container',
  danger: 'bg-error px-gutter web:hover:opacity-90',
  // Actions that shouldn't compete with the main one.
  ghost: 'px-sm web:hover:bg-surface-container',
  'ghost-danger': 'px-sm web:hover:bg-surface-container',
} as const;

const LABEL = {
  primary: 'text-on-primary',
  secondary: 'text-on-surface',
  danger: 'text-on-error',
  ghost: 'text-on-surface',
  'ghost-danger': 'text-error',
} as const;

export type ButtonVariant = keyof typeof CONTAINER;

export type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: ButtonVariant;
  className?: string;
};

/** Action button. Pill-shaped, meets the 44px touch target. One `primary` per view;
 *  `ghost` for the actions around it. */
export function Button({ label, variant = 'primary', className, disabled, ...props }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      className={cn(
        'min-h-touch-target-min items-center justify-center rounded-full active:opacity-70 web:transition-colors',
        CONTAINER[variant],
        disabled && 'opacity-50',
        className,
      )}
      {...props}
    >
      <Text variant="label-md" className={cn('text-center', LABEL[variant])}>
        {label}
      </Text>
    </Pressable>
  );
}
