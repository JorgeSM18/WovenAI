import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { Button } from '../atoms/Button';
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

type PlanGarment = { id: string; name: string; thumbnailUrl: string | null };

/** Same shape as @woven/data's TripPlanView (ui can't depend on data). */
export type TripPlanSectionView =
  | { status: 'idle' | 'loading' | 'unavailable' | 'not_enough_garments' | 'empty' | 'applied' }
  | {
      status: 'ready';
      days: {
        date: string;
        label: string;
        forecast: string | null;
        note: string | null;
        garments: PlanGarment[];
      }[];
      packingCount: number;
    };

export type TripPlanSectionProps = {
  view: TripPlanSectionView;
  canGenerate: boolean;
  onGenerate: () => void;
  onApply: () => void;
  onDiscard: () => void;
  isApplying: boolean;
  applyError?: string | null;
};

const PLAN_MESSAGES = {
  unavailable: 'La IA no está disponible ahora. Puedes preparar la maleta a mano más abajo.',
  not_enough_garments: 'Añade al menos dos prendas a tu armario para que la IA prepare la maleta.',
  empty: 'La IA no encontró una combinación con tus prendas. Inténtalo de nuevo.',
  applied: '¡Listo! Los looks de cada día y el equipaje ya están en el viaje.',
} as const;

/** "Maleta con IA": one look per day from the user's wardrobe, reusing garments
 *  to keep the suitcase small. Nothing is saved until the user applies it. */
export function TripPlanSection({
  view,
  canGenerate,
  onGenerate,
  onApply,
  onDiscard,
  isApplying,
  applyError,
}: TripPlanSectionProps) {
  return (
    <View
      className="gap-md rounded-xl bg-surface-container-low p-md"
      accessibilityLiveRegion="polite"
    >
      <View className="gap-base">
        <Text variant="title-sm" className="text-on-surface">
          Maleta con IA
        </Text>
        <Text variant="body-md" className="text-on-surface-variant">
          Un look para cada día según el tiempo, reutilizando prendas para llevar lo justo.
        </Text>
      </View>

      {view.status === 'loading' ? (
        <View className="flex-row items-center gap-sm">
          <ActivityIndicator />
          <Text variant="body-md" className="text-on-surface-variant">
            Preparando tu maleta…
          </Text>
        </View>
      ) : view.status === 'ready' ? (
        <>
          {view.days.map((day) => (
            <View key={day.date} className="gap-xs">
              <Text variant="body-lg" className="text-on-surface">
                {day.label}
                {day.forecast ? ` · ${day.forecast}` : ''}
              </Text>
              {day.note ? (
                <Text variant="body-md" className="text-on-surface-variant">
                  {day.note}
                </Text>
              ) : null}
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-xs">
                  {day.garments.map((garment) => (
                    <View
                      key={garment.id}
                      accessibilityLabel={garment.name}
                      className="aspect-[3/4] overflow-hidden rounded-lg bg-garment-backdrop"
                      style={{ width: 56 }}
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
                  ))}
                </View>
              </ScrollView>
            </View>
          ))}
          <Text variant="label-caps" className="text-on-surface-variant">
            Llevarás {view.packingCount} {view.packingCount === 1 ? 'prenda' : 'prendas'}
          </Text>
          {applyError ? (
            <Text variant="body-md" className="text-error">
              {applyError}
            </Text>
          ) : null}
          <Button
            label={isApplying ? 'Aplicando…' : 'Aplicar al viaje'}
            disabled={isApplying}
            onPress={onApply}
          />
          <View className="flex-row gap-sm">
            <Button
              label="Otra propuesta"
              variant="secondary"
              className="flex-1"
              disabled={isApplying}
              onPress={onGenerate}
            />
            <Button
              label="Descartar"
              variant="secondary"
              className="flex-1"
              disabled={isApplying}
              onPress={onDiscard}
            />
          </View>
        </>
      ) : (
        <>
          {view.status !== 'idle' ? (
            <Text
              variant="body-md"
              className={view.status === 'applied' ? 'text-on-surface' : 'text-on-surface-variant'}
            >
              {PLAN_MESSAGES[view.status]}
            </Text>
          ) : null}
          <Button
            label={view.status === 'idle' ? 'Preparar maleta con IA' : 'Volver a preparar'}
            variant={view.status === 'idle' ? 'primary' : 'secondary'}
            disabled={!canGenerate}
            onPress={onGenerate}
          />
        </>
      )}
    </View>
  );
}
