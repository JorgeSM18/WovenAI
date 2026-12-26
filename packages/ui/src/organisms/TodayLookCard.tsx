import { autoLayoutOutfit } from '@woven/core';
import { Pressable, View } from 'react-native';

import { Button } from '../atoms/Button';
import { Icon } from '../atoms/Icon';
import { Skeleton } from '../atoms/Skeleton';
import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';
import { OutfitCanvas } from './OutfitCanvas';

export type TodayLookCardProps = {
  greeting: string;
  /** Formatted weather ("Lisboa · 18°C · Lluvia"), or null without a city. */
  weather: string | null;
  /** The proposal; null when the wardrobe can't make one yet. */
  garments:
    { id: string; name: string; categoryName: string; thumbnailUrl: string | null }[] | null;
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

/** The garments as a flat lay, the way the look will be saved. */
const flatLay = (garments: NonNullable<TodayLookCardProps['garments']>) =>
  autoLayoutOutfit(garments).flatMap((item) => {
    const garment = garments.find(({ id }) => id === item.garmentId);
    return garment ? [{ ...item, name: garment.name, thumbnailUrl: garment.thumbnailUrl }] : [];
  });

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
    <View className={cn('gap-gutter', className)}>
      <View className="gap-base">
        <Text variant="headline-lg-mobile" className="text-on-surface" accessibilityRole="header">
          {greeting}
        </Text>
        <Text variant="body-md" className="text-on-surface-variant">
          {weather ? `El look de hoy · ${weather}` : 'El look de hoy'}
        </Text>
      </View>

      {isLoading ? (
        <Skeleton className="aspect-[3/4] w-full md:w-1/2" />
      ) : garments ? (
        <View className="gap-gutter md:flex-row md:gap-lg">
          <View
            // Decorative: the garments are listed next to it.
            aria-hidden
            className="overflow-hidden rounded-lg bg-garment-backdrop md:w-1/2"
          >
            <OutfitCanvas items={flatLay(garments)} />
          </View>
          <View className="gap-gutter md:flex-1">
            <View className="flex-row flex-wrap gap-xs">
              <Button
                label={isSaving ? 'Guardando…' : 'Guardar look'}
                disabled={isSaving}
                onPress={onSave}
              />
              <Button label="Otra propuesta" variant="ghost" onPress={onNext} />
            </View>
            {error ? (
              <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
            <View>
              {garments.map((garment) => (
                <Pressable
                  key={garment.id}
                  accessibilityRole="button"
                  accessibilityLabel={garment.name}
                  onPress={() => onOpenGarment(garment.id)}
                  className="min-h-touch-target-min flex-row items-center gap-sm border-t border-outline-variant py-xs active:opacity-70"
                >
                  <Text variant="body-md" className="flex-1 text-on-surface" numberOfLines={1}>
                    {garment.name}
                  </Text>
                  <Icon name="chevron-right" size={20} className="text-on-surface-variant" />
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      ) : (
        <View className="items-start gap-sm rounded-lg bg-surface-container p-gutter">
          <Text variant="body-md" className="max-w-md text-on-surface">
            Añade una parte de arriba y una de abajo, o un vestido, y te propondremos qué ponerte.
          </Text>
          <Button label="Añadir prendas" onPress={onAddGarments} />
        </View>
      )}

      {onSetCity ? (
        <Button
          label="Elige tu ciudad para acertar con el tiempo"
          variant="ghost"
          className="self-start"
          onPress={onSetCity}
        />
      ) : null}
    </View>
  );
}
