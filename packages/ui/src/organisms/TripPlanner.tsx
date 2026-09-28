import { Image } from 'expo-image';
import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';
import { CollectionChipRow } from '../molecules/CollectionChipRow';

export type PackableGarment = { id: string; name: string; thumbnailUrl: string | null };

export type TripPackingSectionProps = {
  garments: PackableGarment[];
  packedIds: Set<string>;
  onToggle: (garmentId: string, isPacked: boolean) => void;
};

/** Trip luggage: tap a garment to add it to / remove it from the suitcase. */
export function TripPackingSection({ garments, packedIds, onToggle }: TripPackingSectionProps) {
  return (
    <View className="gap-sm">
      <Text variant="label-caps" className="text-on-surface-variant">
        Equipaje ({packedIds.size})
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-sm">
          {garments.map((garment) => {
            const isPacked = packedIds.has(garment.id);
            return (
              <Pressable
                key={garment.id}
                accessibilityRole="button"
                accessibilityLabel={`${isPacked ? 'Quitar' : 'Añadir'} ${garment.name}`}
                accessibilityState={{ selected: isPacked }}
                onPress={() => onToggle(garment.id, isPacked)}
                style={{ width: 72 }}
              >
                <View
                  className={cn(
                    'aspect-[3/4] overflow-hidden rounded-lg bg-garment-backdrop',
                    isPacked && 'border-2 border-primary',
                  )}
                >
                  {garment.thumbnailUrl ? (
                    <Image
                      source={{ uri: garment.thumbnailUrl }}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                      style={{ width: '100%', height: '100%' }}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

export type TripDayRowProps = {
  /** Display label of the day (e.g. "12 oct"). */
  label: string;
  /** Formatted forecast ("18°C · Lluvia"), if any. */
  forecast: string | null;
  outfits: { id: string; name: string }[];
  selectedOutfitId: string | null;
  onSelectOutfit: (outfitId: string) => void;
};

/** One day of the trip: its forecast and the look assigned to it. */
export function TripDayRow({
  label,
  forecast,
  outfits,
  selectedOutfitId,
  onSelectOutfit,
}: TripDayRowProps) {
  const selected = outfits.find((outfit) => outfit.id === selectedOutfitId);
  return (
    <View className="gap-xs">
      <Text variant="body-lg" className="text-on-surface">
        {label}
        {selected ? ` · ${selected.name}` : ''}
      </Text>
      {forecast ? (
        <Text variant="body-md" className="text-on-surface-variant">
          {forecast}
        </Text>
      ) : null}
      <CollectionChipRow
        items={outfits.map((outfit) => ({ value: outfit.id, label: outfit.name }))}
        selected={selectedOutfitId}
        onSelect={onSelectOutfit}
      />
    </View>
  );
}
