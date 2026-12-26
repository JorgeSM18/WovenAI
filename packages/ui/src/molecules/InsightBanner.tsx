import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Icon, type IconName } from '../atoms/Icon';
import { Text } from '../atoms/Text';

export type InsightBannerProps = {
  text: string;
  icon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
  isBusy?: boolean;
};

/** Something the app noticed, with the action that solves it. */
export function InsightBanner({
  text,
  icon = 'lightbulb-outline',
  actionLabel,
  onAction,
  isBusy = false,
}: InsightBannerProps) {
  return (
    <View className="flex-row flex-wrap items-center gap-xs rounded-lg bg-surface-container py-xs pl-sm pr-xs">
      <Icon name={icon} size={20} className="text-on-surface-variant" />
      <Text variant="label-sm" className="min-w-0 shrink grow basis-1/2 py-xs text-on-surface">
        {text}
      </Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="ghost" disabled={isBusy} onPress={onAction} />
      ) : null}
    </View>
  );
}
