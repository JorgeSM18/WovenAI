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
    <View className="flex-row flex-wrap items-center gap-sm rounded-xl border border-outline-variant bg-surface-container-low p-sm">
      <Icon name={icon} size={22} className="text-on-surface-variant" />
      <Text variant="body-md" className="min-w-48 flex-1 text-on-surface">
        {text}
      </Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="secondary" disabled={isBusy} onPress={onAction} />
      ) : null}
    </View>
  );
}
