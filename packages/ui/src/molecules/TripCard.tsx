import { Pressable, View } from 'react-native';

import { Badge } from '../atoms/Badge';
import { Text } from '../atoms/Text';

export type TripCardProps = {
  destination: string;
  /** Display labels, already formatted by the app. */
  status: string;
  dates: string;
  onPress?: () => void;
};

/** Trip in the Viajes list: destination, status badge and date range. */
export function TripCard({ destination, status, dates, onPress }: TripCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${destination}, ${dates}`}
      onPress={onPress}
      className="gap-xs rounded-lg border border-outline-variant bg-surface-container-lowest p-md active:opacity-70"
    >
      <View className="flex-row items-center justify-between gap-sm">
        <Text variant="title-sm" className="flex-1 text-on-surface" numberOfLines={1}>
          {destination}
        </Text>
        <Badge label={status} />
      </View>
      <Text variant="body-md" className="text-on-surface-variant">
        {dates}
      </Text>
    </Pressable>
  );
}
