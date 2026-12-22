import { categoryLabel } from '@woven/core';
import { ScrollView, View } from 'react-native';

import { Text } from '../atoms/Text';
import { GarmentCard } from '../molecules/GarmentCard';

export type GarmentRowItem = {
  id: string;
  name: string;
  /** Stored (English) name; translated for display. */
  categoryName: string;
  thumbnailUrl: string | null;
  isFavorite: boolean;
};

export type GarmentRowSectionProps = {
  title: string;
  description?: string;
  /** Shown when there are no garments. */
  emptyText?: string;
  items: GarmentRowItem[];
  onOpen: (id: string) => void;
  /** Card width in px (wider on web). */
  cardWidth?: number;
};

/** A titled horizontal row of garments (forgotten pieces, similar garments…). */
export function GarmentRowSection({
  title,
  description,
  emptyText,
  items,
  onOpen,
  cardWidth = 140,
}: GarmentRowSectionProps) {
  return (
    <View className="gap-sm">
      <View className="gap-base">
        <Text variant="headline-md" className="text-on-surface" accessibilityRole="header">
          {title}
        </Text>
        {description ? (
          <Text variant="body-md" className="text-on-surface-variant">
            {description}
          </Text>
        ) : null}
      </View>
      {items.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-sm">
            {items.map((item) => (
              <View key={item.id} style={{ width: cardWidth }}>
                <GarmentCard
                  name={item.name}
                  category={categoryLabel(item.categoryName)}
                  imageUri={item.thumbnailUrl}
                  isFavorite={item.isFavorite}
                  onPress={() => onOpen(item.id)}
                />
              </View>
            ))}
          </View>
        </ScrollView>
      ) : emptyText ? (
        <Text variant="body-md" className="text-on-surface-variant">
          {emptyText}
        </Text>
      ) : null}
    </View>
  );
}
