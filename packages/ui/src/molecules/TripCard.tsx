import { Pressable, View } from 'react-native';

import { Text } from '../atoms/Text';

export type TripCardProps = {
  destination: string;
  /** Display labels, already formatted by the app. */
  status: string;
  dates: string;
  /** Already over: shown in a softer tone. */
  isPast?: boolean;
  onPress?: () => void;
};

/** Trip in the Viajes list: destination, date range and status. */
export function TripCard({ destination, status, dates, isPast = false, onPress }: TripCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${destination}, ${status}, ${dates}`}
      onPress={onPress}
      className="gap-base border-t border-outline-variant py-gutter active:opacity-70 web:transition-colors web:hover:border-primary"
    >
      <Text
        variant="headline-lg-mobile"
        className={isPast ? 'text-on-surface-variant' : 'text-on-surface'}
        numberOfLines={1}
      >
        {destination}
      </Text>
      <View className="flex-row justify-between gap-sm">
        <Text variant="body-md" className="flex-1 text-on-surface-variant">
          {dates}
        </Text>
        <Text variant="label-md" className={isPast ? 'text-on-surface-variant' : 'text-on-surface'}>
          {status}
        </Text>
      </View>
    </Pressable>
  );
}
