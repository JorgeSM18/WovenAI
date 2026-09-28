import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type OutfitCardProps = {
  name: string;
  /** Up to 4 garment thumbnails, shown as a cover mosaic. */
  previewUrls: string[];
  onPress?: () => void;
  className?: string;
};

/** Saved look in a grid: a mosaic of its garments plus its name. */
export function OutfitCard({ name, previewUrls, onPress, className }: OutfitCardProps) {
  const urls = previewUrls.slice(0, 4);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={onPress}
      className={cn('gap-xs active:opacity-70', className)}
    >
      <View className="aspect-square w-full overflow-hidden rounded-lg bg-surface-container">
        {urls.length > 0 ? (
          <View className="h-full w-full flex-row flex-wrap">
            {urls.map((url, index) => (
              <Image
                key={index}
                source={{ uri: url }}
                contentFit="cover"
                cachePolicy="memory-disk"
                style={{
                  width: urls.length === 1 ? '100%' : '50%',
                  height: urls.length <= 2 ? '100%' : '50%',
                }}
              />
            ))}
          </View>
        ) : null}
      </View>
      <Text variant="body-md" className="text-on-surface" numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
}
