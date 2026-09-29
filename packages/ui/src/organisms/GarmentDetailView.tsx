import { Image } from 'expo-image';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { ColorSwatch } from '../atoms/ColorSwatch';
import { Text } from '../atoms/Text';

function Attribute({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text variant="label-caps" className="text-on-surface-variant">
        {label}
      </Text>
      <Text variant="body-lg" className="text-on-surface">
        {value}
      </Text>
    </View>
  );
}

export type GarmentDetailViewProps = {
  name: string;
  /** Signed image URL (cutout preferred); the neutral backdrop shows while absent. */
  imageUrl: string | null;
  /** Display labels, already translated by the app. */
  category: string;
  color: string;
  colorHex: string;
  season?: string | null;
  status: string;
  /** Formatted "last worn" (e.g. "Hoy", "12 oct", "Nunca"). */
  lastWorn: string;
  /** Set when an action (mark worn, delete) failed. */
  error?: string | null;
  isMarkingWorn?: boolean;
  isDeleting?: boolean;
  onMarkWorn: () => void;
  /** Ask for confirmation before calling (platform dialog lives in the app). */
  onDelete: () => void;
};

/** A garment's detail body: cutout on the neutral backdrop, attributes and actions. */
export function GarmentDetailView({
  name,
  imageUrl,
  category,
  color,
  colorHex,
  season,
  status,
  lastWorn,
  error,
  isMarkingWorn = false,
  isDeleting = false,
  onMarkWorn,
  onDelete,
}: GarmentDetailViewProps) {
  return (
    <View className="gap-lg">
      <View className="aspect-[3/4] w-full overflow-hidden rounded-lg bg-garment-backdrop">
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            contentFit="contain"
            cachePolicy="memory-disk"
            accessibilityLabel={name}
            // expo-image isn't NativeWind-interop'd: className would be ignored.
            style={{ width: '100%', height: '100%' }}
          />
        ) : null}
      </View>

      <Text variant="headline-md" className="text-on-surface">
        {name}
      </Text>

      <View className="gap-md">
        <Attribute label="Categoría" value={category} />
        <View className="flex-row items-center justify-between">
          <Text variant="label-caps" className="text-on-surface-variant">
            Color
          </Text>
          <View className="flex-row items-center gap-sm">
            <Text variant="body-lg" className="text-on-surface">
              {color}
            </Text>
            <ColorSwatch color={colorHex} accessibilityLabel={color} disabled />
          </View>
        </View>
        {season ? <Attribute label="Temporada" value={season} /> : null}
        <Attribute label="Estado" value={status} />
        <Attribute label="Última vez usada" value={lastWorn} />
      </View>

      {error ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <Button
        label={isMarkingWorn ? 'Guardando…' : 'Marcar como usada hoy'}
        disabled={isMarkingWorn}
        onPress={onMarkWorn}
      />
      <Button
        label={isDeleting ? 'Eliminando…' : 'Eliminar prenda'}
        variant="secondary"
        disabled={isDeleting}
        onPress={onDelete}
      />
    </View>
  );
}
