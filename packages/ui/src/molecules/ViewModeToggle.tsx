import { Pressable, View } from 'react-native';

import { Icon, type IconName } from '../atoms/Icon';
import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type ViewModeOption = {
  value: string;
  label: string;
  /** Shown instead of the label, which screen readers still get. */
  icon?: IconName;
};

export type ViewModeToggleProps = {
  options: ViewModeOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

/** Segmented control: one of a few fixed options (view density, theme, units…). */
export function ViewModeToggle({ options, value, onChange, className }: ViewModeToggleProps) {
  return (
    <View
      accessibilityRole="radiogroup"
      className={cn('flex-row rounded-full bg-surface-container-high p-base', className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            aria-checked={active}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            className={cn(
              'min-h-touch-target-min min-w-touch-target-min flex-1 items-center justify-center rounded-full px-xs web:transition-colors',
              active && 'bg-surface-container-lowest',
            )}
          >
            {option.icon ? (
              <Icon
                name={option.icon}
                size={20}
                className={active ? 'text-primary' : 'text-on-surface-variant'}
              />
            ) : (
              <Text
                variant="label-sm"
                className={cn('text-center', active ? 'text-primary' : 'text-on-surface-variant')}
              >
                {option.label}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
