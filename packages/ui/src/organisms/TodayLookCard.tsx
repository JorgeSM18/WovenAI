import { View } from 'react-native';

import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type TodayLookCardProps = {
  greeting: string;
  className?: string;
};

/** Home hero "El look de hoy". The AI outfit + weather recommendation is PD-05
 *  (T-0702); until it lands this is an intentional reserved slot (charcoal card
 *  + "Próximamente" tag), not a flat stub. */
export function TodayLookCard({ greeting, className }: TodayLookCardProps) {
  return (
    <View className={cn('gap-sm rounded-xl bg-primary p-md', className)}>
      <View className="flex-row items-center justify-between gap-sm">
        <Text variant="label-caps" className="flex-1 text-on-primary/70" numberOfLines={1}>
          El look de hoy
        </Text>
        <View className="shrink-0 rounded-full bg-on-primary/15 px-sm py-xs">
          <Text variant="label-caps" className="text-on-primary">
            Próximamente
          </Text>
        </View>
      </View>
      <Text variant="headline-lg-mobile" className="text-on-primary">
        {greeting}
      </Text>
      <Text variant="body-md" className="text-on-primary/80">
        Tu outfit recomendado con IA según el clima aparecerá aquí.
      </Text>
    </View>
  );
}
