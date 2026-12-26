import { Pressable, View } from 'react-native';

import { Text } from '../atoms/Text';
import { OutfitCanvas, type OutfitCanvasItem } from './OutfitCanvas';
import { cn } from '../utils/cn';

export type OutfitCardProps = {
  name: string;
  items: OutfitCanvasItem[];
  /** Match score (0-100), if it was rated. */
  score?: number | null;
  onPress?: () => void;
  className?: string;
};

/** Saved look in a grid: its composition in small, plus its name and score. */
export function OutfitCard({ name, items, score, onPress, className }: OutfitCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={score != null ? `${name}, ${score} de 100` : name}
      onPress={onPress}
      className={cn('group gap-xs active:opacity-70', className)}
    >
      <View className="aspect-[3/4] w-full overflow-hidden rounded-lg bg-garment-backdrop web:transition-transform web:duration-300 web:motion-safe:group-hover:scale-[1.02]">
        <OutfitCanvas items={items} />
      </View>
      <View className="flex-row items-center gap-xs">
        <Text variant="label-md" className="flex-1 text-on-surface" numberOfLines={1}>
          {name}
        </Text>
        {score != null ? (
          <Text variant="label-sm" className="text-on-surface-variant">
            {score}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
