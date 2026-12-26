import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Icon } from '../atoms/Icon';
import { IconButton } from '../atoms/IconButton';
import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type FlowHeaderProps = {
  /** Leave it out when the content below starts with its own title. */
  title?: string;
  /** Shows a back chevron when provided. */
  onBack?: () => void;
  /** For editors opened on top of a screen: a cross instead of the chevron. */
  closes?: boolean;
  trailing?: ReactNode;
  className?: string;
};

/** Header for full-screen flows: back chevron, title, optional trailing action. */
export function FlowHeader({
  title,
  onBack,
  closes = false,
  trailing,
  className,
}: FlowHeaderProps) {
  return (
    <View className={cn('flex-row items-center gap-xs bg-surface px-xs pt-xs md:px-sm', className)}>
      {onBack ? (
        <IconButton
          icon={<Icon name={closes ? 'close' : 'chevron-left'} size={26} />}
          accessibilityLabel={closes ? 'Cerrar' : 'Volver'}
          onPress={onBack}
        />
      ) : null}
      {title ? (
        <Text
          variant="title-sm"
          className="flex-1 text-on-surface"
          numberOfLines={1}
          accessibilityRole="header"
          aria-level={1}
        >
          {title}
        </Text>
      ) : (
        <View className="flex-1" />
      )}
      {trailing}
    </View>
  );
}
