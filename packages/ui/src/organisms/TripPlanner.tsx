import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button } from '../atoms/Button';
import { Text } from '../atoms/Text';
import { CollectionChipRow } from '../molecules/CollectionChipRow';
import { InsightBanner } from '../molecules/InsightBanner';
import { GarmentPicker, GarmentTile, type PickableGarment } from './GarmentPicker';
import { OutfitCanvas, type OutfitCanvasItem } from './OutfitCanvas';

export type TripPackingSectionProps = {
  /** The whole wardrobe. */
  garments: PickableGarment[];
  packedIds: Set<string>;
  onToggle: (garmentId: string, isPacked: boolean) => void;
  /** What the suitcase lacks for the forecast. */
  insight?: { text: string; garmentId: string | null } | null;
  error?: string | null;
};

/** Trip luggage: what's in the suitcase, what it lacks, and the wardrobe to add from. */
export function TripPackingSection({
  garments,
  packedIds,
  onToggle,
  insight,
  error,
}: TripPackingSectionProps) {
  const [picking, setPicking] = useState(false);
  const packed = garments.filter((garment) => packedIds.has(garment.id));
  const missingId = insight?.garmentId;
  return (
    <View className="gap-sm">
      <Text variant="title-sm" className="text-on-surface" accessibilityRole="header">
        Equipaje ({packed.length})
      </Text>
      {insight ? (
        <InsightBanner
          icon="weather-partly-rainy"
          text={insight.text}
          actionLabel={missingId ? 'Añadir a la maleta' : undefined}
          onAction={missingId ? () => onToggle(missingId, false) : undefined}
        />
      ) : null}
      {error ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      {packed.length > 0 ? (
        <View className="flex-row flex-wrap gap-sm">
          {packed.map((garment) => (
            <GarmentTile
              key={garment.id}
              garment={garment}
              selected
              label={`Quitar ${garment.name} de la maleta`}
              onPress={() => onToggle(garment.id, true)}
            />
          ))}
        </View>
      ) : (
        <Text variant="body-md" className="text-on-surface-variant">
          La maleta está vacía.
        </Text>
      )}
      <Button
        label={picking ? 'Cerrar el armario' : 'Añadir prendas'}
        variant="secondary"
        accessibilityState={{ expanded: picking }}
        onPress={() => setPicking(!picking)}
      />
      {picking ? (
        <GarmentPicker
          garments={garments}
          selectedIds={[...packedIds]}
          onToggle={(id) => onToggle(id, packedIds.has(id))}
        />
      ) : null}
    </View>
  );
}

const NO_LOOK = '__none__';

export type TripDayRowProps = {
  /** Display label of the day (e.g. "12 oct"). */
  label: string;
  /** Formatted forecast ("18°C · Lluvia"), if any. */
  forecast: string | null;
  outfits: { id: string; name: string }[];
  selected: { id: string; name: string; items: OutfitCanvasItem[] } | null;
  /** Why the look doesn't cover the day's weather ("Look incompleto"). */
  warning?: string | null;
  /** `null` leaves the day without a look. */
  onSelectOutfit: (outfitId: string | null) => void;
};

/** One day of the trip: its forecast and the look assigned to it. */
export function TripDayRow({
  label,
  forecast,
  outfits,
  selected,
  warning,
  onSelectOutfit,
}: TripDayRowProps) {
  return (
    <View className="flex-row gap-sm border-t border-outline-variant pt-sm">
      <View className="aspect-[3/4] w-20 self-start overflow-hidden rounded-lg bg-garment-backdrop">
        {selected ? <OutfitCanvas items={selected.items} /> : null}
      </View>
      <View className="flex-1 gap-xs">
        <Text variant="body-lg" className="text-on-surface">
          {[label, forecast].filter(Boolean).join(' · ')}
        </Text>
        <Text variant="body-md" className="text-on-surface-variant" numberOfLines={1}>
          {selected?.name ?? 'Sin look'}
        </Text>
        {warning ? (
          <Text variant="body-md" className="text-error">
            Look incompleto. {warning}
          </Text>
        ) : null}
        {outfits.length > 0 ? (
          <CollectionChipRow
            items={[
              { value: NO_LOOK, label: 'Sin look' },
              ...outfits.map((outfit) => ({ value: outfit.id, label: outfit.name })),
            ]}
            selected={selected?.id ?? NO_LOOK}
            onSelect={(value) => onSelectOutfit(value === NO_LOOK ? null : value)}
          />
        ) : null}
      </View>
    </View>
  );
}

/** Same shape as @woven/data's TripPlanView (ui can't depend on data). */
export type TripPlanSectionView =
  | { status: 'idle' | 'empty' | 'applied' }
  | {
      status: 'ready';
      days: {
        date: string;
        label: string;
        forecast: string | null;
        note: string | null;
        garments: PickableGarment[];
      }[];
      packingCount: number;
      /** Trip days no look could be made for. */
      uncovered: number;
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
  empty:
    'Para proponerte looks hace falta al menos una parte de arriba y una de abajo, o un vestido.',
  applied: 'Listo: los looks de cada día y el equipaje ya están en el viaje.',
} as const;

/** "Maleta automática": one look per day from the user's wardrobe, reusing garments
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
        <Text variant="title-sm" className="text-on-surface" accessibilityRole="header">
          Maleta automática
        </Text>
        <Text variant="body-md" className="text-on-surface-variant">
          Un look para cada día según el tiempo, reutilizando prendas para llevar lo justo.
        </Text>
      </View>

      {view.status === 'ready' ? (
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
                      className="aspect-[3/4] w-16 overflow-hidden rounded-lg bg-garment-backdrop"
                    >
                      {garment.thumbnailUrl ? (
                        <Image
                          source={{ uri: garment.thumbnailUrl }}
                          contentFit="contain"
                          cachePolicy="memory-disk"
                          accessibilityLabel={garment.name}
                          style={{ width: '100%', height: '100%' }}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          ))}
          <Text variant="body-md" className="text-on-surface">
            Llevarás {view.packingCount} {view.packingCount === 1 ? 'prenda' : 'prendas'}.
            {view.uncovered > 0
              ? ` Quedan ${view.uncovered} ${view.uncovered === 1 ? 'día' : 'días'} sin look.`
              : ''}
          </Text>
          <Text variant="body-md" className="text-on-surface-variant">
            Al aplicarla se cambian los looks de estos días y se añaden las prendas a la maleta.
          </Text>
          {applyError ? (
            <Text variant="body-md" className="text-error">
              {applyError}
            </Text>
          ) : null}
          <View className="flex-row flex-wrap gap-sm">
            <Button
              label={isApplying ? 'Aplicando…' : 'Aplicar al viaje'}
              disabled={isApplying}
              onPress={onApply}
            />
            <Button
              label="Descartar"
              variant="secondary"
              disabled={isApplying}
              onPress={onDiscard}
            />
          </View>
        </>
      ) : (
        <>
          {view.status !== 'idle' ? (
            <Text variant="body-md" className="text-on-surface">
              {PLAN_MESSAGES[view.status]}
            </Text>
          ) : null}
          <Button
            label={view.status === 'idle' ? 'Preparar maleta' : 'Volver a preparar'}
            variant={view.status === 'idle' ? 'primary' : 'secondary'}
            disabled={!canGenerate}
            onPress={onGenerate}
          />
        </>
      )}
    </View>
  );
}
