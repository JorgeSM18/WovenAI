import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type TopNavItem = {
  key: string;
  label: string;
};

export type TopNavBarProps = {
  items: TopNavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  /** Leading slot; defaults to the Woven wordmark. */
  leading?: ReactNode;
  /** Trailing slot (e.g. avatar/actions). */
  trailing?: ReactNode;
  className?: string;
};

/** Desktop/tablet top navigation bar (wordmark + text links + trailing slot). */
export function TopNavBar({
  items,
  activeKey,
  onSelect,
  leading,
  trailing,
  className,
}: TopNavBarProps) {
  return (
    <View className={cn('border-b border-outline-variant bg-surface', className)}>
      <View className="w-full max-w-6xl flex-row items-center justify-between self-center px-md py-xs">
        <View className="flex-row items-center gap-lg">
          {leading ?? (
            <Text variant="headline-md" className="text-primary">
              Woven
            </Text>
          )}
          <View accessibilityRole="tablist" className="flex-row items-center gap-gutter">
            {items.map((item) => {
              const active = item.key === activeKey;
              return (
                <Pressable
                  key={item.key}
                  accessibilityRole="tab"
                  accessibilityLabel={item.label}
                  aria-selected={active}
                  onPress={() => onSelect(item.key)}
                  className={cn(
                    'min-h-touch-target-min justify-center border-b-2 web:transition-colors',
                    active
                      ? 'border-primary'
                      : 'border-transparent web:hover:border-outline-variant',
                  )}
                >
                  <Text
                    variant="label-md"
                    className={active ? 'text-primary' : 'text-on-surface-variant'}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        {trailing}
      </View>
    </View>
  );
}
