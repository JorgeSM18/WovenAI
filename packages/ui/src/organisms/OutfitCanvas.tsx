import { Image } from 'expo-image';
import { View } from 'react-native';

import { cn } from '../utils/cn';

/** Box of a garment on the outfit canvas. Positions saved by the Studio are in
 *  pixels relative to this box, so every renderer must use the same size.
 *  Free-form canvas sizes are pixel-based, not design tokens. */
export const OUTFIT_ITEM_SIZE = { width: 110, height: 150 } as const;

export type OutfitCanvasItem = {
  garmentId: string;
  thumbnailUrl: string | null;
  posX: number;
  posY: number;
  zIndex: number;
  rotation: number;
  scale: number;
};

export type OutfitCanvasProps = {
  items: OutfitCanvasItem[];
  className?: string;
};

/** Read-only outfit composition: each garment where the Studio left it. Its
 *  height grows to fit the lowest item so nothing is clipped. */
export function OutfitCanvas({ items, className }: OutfitCanvasProps) {
  const minHeight = Math.max(
    0,
    ...items.map((item) => item.posY + OUTFIT_ITEM_SIZE.height * item.scale),
  );

  return (
    <View className={cn('relative', className)} style={{ minHeight }}>
      {items.map((item) => (
        <View
          key={item.garmentId}
          accessibilityLabel="Prenda del look"
          style={{
            position: 'absolute',
            left: item.posX,
            top: item.posY,
            width: OUTFIT_ITEM_SIZE.width,
            height: OUTFIT_ITEM_SIZE.height,
            zIndex: item.zIndex,
            transform: [{ scale: item.scale }, { rotate: `${item.rotation}rad` }],
          }}
        >
          <View
            className="overflow-hidden rounded-lg bg-surface-container"
            style={{ width: '100%', height: '100%' }}
          >
            {item.thumbnailUrl ? (
              <Image
                source={{ uri: item.thumbnailUrl }}
                contentFit="cover"
                cachePolicy="memory-disk"
                style={{ width: '100%', height: '100%' }}
              />
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}
