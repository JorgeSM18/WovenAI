import { Pressable, View } from 'react-native';

import { GarmentPhoto } from '../atoms/GarmentPhoto';
import { Icon } from '../atoms/Icon';
import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type GarmentCardProps = {
  name: string;
  /** Optional category, below the name. */
  category?: string;
  /** Dense grid: square image and only the name. */
  compact?: boolean;
  /** Signed thumbnail URL; a placeholder shows while absent. */
  imageUri?: string | null;
  isFavorite?: boolean;
  onPress?: () => void;
  className?: string;
};

/** Wardrobe grid item: garment thumbnail with its name (and optional category). */
export function GarmentCard({
  name,
  category,
  compact = false,
  imageUri,
  isFavorite,
  onPress,
  className,
}: GarmentCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, category, isFavorite && 'favorita'].filter(Boolean).join(', ')}
      onPress={onPress}
      className={cn('group gap-xs active:opacity-70', className)}
    >
      <View>
        <GarmentPhoto
          uri={imageUri}
          className={cn(
            'web:transition-transform web:duration-300 web:motion-safe:group-hover:scale-[1.02]',
            compact ? 'aspect-square p-xs' : 'aspect-[3/4] p-sm',
          )}
        />
        {isFavorite ? (
          <View className="absolute right-xs top-xs">
            <Icon name="heart" size={18} className="text-primary" />
          </View>
        ) : null}
      </View>
      <View>
        <Text
          variant={compact ? 'label-sm' : 'label-md'}
          className="text-on-surface"
          numberOfLines={1}
        >
          {name}
        </Text>
        {category && !compact ? (
          <Text variant="label-sm" className="text-on-surface-variant" numberOfLines={1}>
            {category}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
