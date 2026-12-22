import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Button } from '../atoms/Button';
import { Skeleton } from '../atoms/Skeleton';
import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type TodayLookCardProps = {
  greeting: string;
  /** Formatted weather ("Lisboa · 18°C · Lluvia"), or null without a city. */
  weather: string | null;
  /** The proposal; null when the wardrobe can't make one yet. */
  garments: { id: string; name: string; thumbnailUrl: string | null }[] | null;
  isLoading?: boolean;
  isSaving?: boolean;
  error?: string | null;
  onOpenGarment: (id: string) => void;
  onSave: () => void;
  onNext: () => void;
  onAddGarments: () => void;
  /** Shown while the user has no city, to choose one. */
  onSetCity?: () => void;
  className?: string;
};

/** Home hero "El look de hoy": a look from the user's own wardrobe for today. */
export function TodayLookCard({
  greeting,
  weather,
  garments,
  isLoading = false,
  isSaving = false,
  error,
  onOpenGarment,
  onSave,
  onNext,
  onAddGarments,
  onSetCity,
  className,
}: TodayLookCardProps) {
  return (
    <View className={cn('gap-sm rounded-xl bg-surface-container-low p-md', className)}>
      <View className="gap-base">
        <Text variant="headline-lg-mobile" className="text-on-surface" accessibilityRole="header">
          {greeting}
        </Text>
        <Text variant="body-md" className="text-on-surface-variant">
          {weather ? `El look de hoy · ${weather}` : 'El look de hoy'}
        </Text>
      </View>

      {isLoading ? (
        <View className="flex-row gap-sm">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="aspect-[3/4] flex-1" />
          ))}
        </View>
      ) : garments ? (
        <>
          <View className="flex-row gap-sm">
            {garments.map((garment) => (
              <Pressable
                key={garment.id}
                accessibilityRole="button"
                accessibilityLabel={garment.name}
                onPress={() => onOpenGarment(garment.id)}
                className="max-w-48 flex-1 gap-xs active:opacity-70"
              >
                <View className="aspect-[3/4] w-full overflow-hidden rounded-lg bg-garment-backdrop">
                  {garment.thumbnailUrl ? (
                    <Image
                      accessibilityLabel="" // decorative: the name is next to it
                      source={{ uri: garment.thumbnailUrl }}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                      style={{ width: '100%', height: '100%' }}
                    />
                  ) : null}
                </View>
                <Text variant="label-sm" className="text-on-surface" numberOfLines={1}>
                  {garment.name}
                </Text>
              </Pressable>
            ))}
          </View>
          {error ? (
            <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <View className="flex-row flex-wrap gap-sm">
            <Button
              label={isSaving ? 'Guardando…' : 'Guardar look'}
              disabled={isSaving}
              onPress={onSave}
            />
            <Button label="Otra propuesta" variant="secondary" onPress={onNext} />
          </View>
        </>
      ) : (
        <View className="items-start gap-sm">
          <Text variant="body-md" className="text-on-surface">
            Añade una parte de arriba y una de abajo, o un vestido, y te propondremos qué ponerte.
          </Text>
          <Button label="Añadir prendas" onPress={onAddGarments} />
        </View>
      )}

      {onSetCity ? (
        <Button
          label="Elige tu ciudad para acertar con el tiempo"
          variant="secondary"
          onPress={onSetCity}
        />
      ) : null}
    </View>
  );
}
