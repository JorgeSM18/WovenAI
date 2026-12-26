import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '../atoms/Text';

export type ScreenHeaderProps = {
  title: string;
  /** E.g. how many there are; empty while loading. */
  subtitle?: string | null;
  /** The screen's main action; goes below the title when they don't fit side by side. */
  action?: ReactNode;
};

/** Title of a main screen (Armario, Looks, Viajes) with its main action. */
export function ScreenHeader({ title, subtitle, action }: ScreenHeaderProps) {
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-sm">
      <View className="gap-base">
        <Text variant="headline-lg-mobile" className="text-on-surface" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="body-md" className="text-on-surface-variant">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}
