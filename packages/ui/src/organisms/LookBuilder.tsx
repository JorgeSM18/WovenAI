import { categoryLabel, matchLabel } from '@woven/core';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { Icon } from '../atoms/Icon';
import { Input } from '../atoms/Input';
import { ProgressBar } from '../atoms/ProgressBar';
import { Text } from '../atoms/Text';
import { CollectionChipRow } from '../molecules/CollectionChipRow';
import { cn } from '../utils/cn';

export type LookGarment = {
  id: string;
  name: string;
  /** Stored (English) category name; translated for display. */
  categoryName?: string;
  thumbnailUrl: string | null;
};

/** Same shape as @woven/data's OutfitMatch (ui can't depend on data). */
export type LookMatch =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'unavailable' }
  | {
      status: 'ready';
      score: number;
      verdict: string | null;
      suggestions: string[];
      conflicts: string[];
    };

function GarmentTile({
  garment,
  selected,
  onPress,
  label,
}: {
  garment: LookGarment;
  selected: boolean;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      className="w-24 gap-xs active:opacity-70"
    >
      <View
        className={cn(
          'aspect-[3/4] overflow-hidden rounded-lg bg-garment-backdrop',
          selected && 'border-2 border-primary',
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
        {selected ? (
          <View className="absolute right-xs top-xs h-6 w-6 items-center justify-center rounded-full bg-primary">
            <Icon name="check" size={16} className="text-on-primary" />
          </View>
        ) : null}
      </View>
      <Text variant="body-md" className="text-on-surface" numberOfLines={1}>
        {garment.name}
      </Text>
    </Pressable>
  );
}

/** "Tu look": the picked garments; tap one to take it out. */
export function LookBoard({
  garments,
  onRemove,
}: {
  garments: LookGarment[];
  onRemove: (id: string) => void;
}) {
  return (
    <View className="gap-sm">
      <Text variant="label-caps" className="text-on-surface-variant">
        Tu look ({garments.length})
      </Text>
      {garments.length === 0 ? (
        <View className="items-center justify-center rounded-lg border border-dashed border-outline-variant p-lg">
          <Text variant="body-md" className="text-center text-on-surface-variant">
            Elige prendas de tu armario para montar el look.
          </Text>
        </View>
      ) : (
        <View className="flex-row flex-wrap gap-sm">
          {garments.map((garment) => (
            <GarmentTile
              key={garment.id}
              garment={garment}
              selected
              label={`Quitar ${garment.name} del look`}
              onPress={() => onRemove(garment.id)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

/** Live AI opinion of the look: score, verdict, tips and clashes. */
export function OutfitMatchPanel({ match }: { match: LookMatch }) {
  return (
    <View
      className="gap-sm rounded-xl bg-surface-container-low p-md"
      accessibilityLiveRegion="polite"
    >
      <Text variant="label-caps" className="text-on-surface-variant">
        Opinión de la IA
      </Text>

      {match.status === 'idle' ? (
        <Text variant="body-md" className="text-on-surface-variant">
          Elige al menos dos prendas y la IA valorará cómo combinan.
        </Text>
      ) : match.status === 'loading' ? (
        <View className="flex-row items-center gap-sm">
          <ActivityIndicator />
          <Text variant="body-md" className="text-on-surface-variant">
            Analizando la combinación…
          </Text>
        </View>
      ) : match.status === 'unavailable' ? (
        <Text variant="body-md" className="text-on-surface-variant">
          La IA no está disponible ahora. Puedes guardar el look igualmente.
        </Text>
      ) : (
        <>
          <View className="flex-row items-end justify-between gap-sm">
            <Text variant="title-sm" className="flex-1 text-on-surface">
              {matchLabel(match.score)}
            </Text>
            <Text variant="headline-md" className="text-on-surface">
              {match.score}
              <Text variant="body-md" className="text-on-surface-variant">
                /100
              </Text>
            </Text>
          </View>
          <ProgressBar value={match.score} />
          {match.verdict ? (
            <Text variant="body-md" className="text-on-surface">
              {match.verdict}
            </Text>
          ) : null}
          {match.suggestions.map((tip, index) => (
            <View key={`s${index}`} className="flex-row gap-xs">
              <Icon name="lightbulb-outline" size={18} className="text-on-surface-variant" />
              <Text variant="body-md" className="flex-1 text-on-surface-variant">
                {tip}
              </Text>
            </View>
          ))}
          {match.conflicts.map((conflict, index) => (
            <View key={`c${index}`} className="flex-row gap-xs">
              <Icon name="alert-circle-outline" size={18} className="text-error" />
              <Text variant="body-md" className="flex-1 text-error">
                {conflict}
              </Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const ALL = '__all__';

/** The wardrobe to pick from, filterable by category; tap to add or remove. */
export function GarmentPicker({
  garments,
  selectedIds,
  onToggle,
}: {
  garments: LookGarment[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const [category, setCategory] = useState(ALL);
  const categories = [
    ...new Set(garments.map((g) => g.categoryName).filter((name): name is string => !!name)),
  ];
  const visible = category === ALL ? garments : garments.filter((g) => g.categoryName === category);

  return (
    <View className="gap-sm">
      <Text variant="label-caps" className="text-on-surface-variant">
        Tu armario
      </Text>
      {categories.length > 1 ? (
        <CollectionChipRow
          items={[
            { value: ALL, label: 'Todas' },
            ...categories.map((name) => ({ value: name, label: categoryLabel(name) })),
          ]}
          selected={category}
          onSelect={setCategory}
        />
      ) : null}
      <View className="flex-row flex-wrap gap-sm">
        {visible.map((garment) => {
          const selected = selectedIds.includes(garment.id);
          return (
            <GarmentTile
              key={garment.id}
              garment={garment}
              selected={selected}
              label={`${selected ? 'Quitar' : 'Añadir'} ${garment.name}`}
              onPress={() => onToggle(garment.id)}
            />
          );
        })}
      </View>
    </View>
  );
}

export type LookBuilderProps = {
  garments: LookGarment[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  match: LookMatch;
  name: string;
  onNameChange: (name: string) => void;
  saveError?: string | null;
  /** Side-by-side (look + opinion | wardrobe) on wide screens. */
  wide?: boolean;
};

/** Build a look by picking garments; the AI rates the combination as you go. */
export function LookBuilder({
  garments,
  selectedIds,
  onToggle,
  match,
  name,
  onNameChange,
  saveError,
  wide = false,
}: LookBuilderProps) {
  const picked = selectedIds
    .map((id) => garments.find((garment) => garment.id === id))
    .filter((garment): garment is LookGarment => !!garment);

  const look = (
    <View className="gap-md">
      <LookBoard garments={picked} onRemove={onToggle} />
      <OutfitMatchPanel match={match} />
      {picked.length > 0 ? (
        <Input
          label="Nombre del look"
          placeholder="p. ej. Cena de viernes"
          value={name}
          onChangeText={onNameChange}
        />
      ) : null}
      {saveError ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {saveError}
        </Text>
      ) : null}
    </View>
  );
  const picker = (
    <GarmentPicker garments={garments} selectedIds={selectedIds} onToggle={onToggle} />
  );

  return wide ? (
    <View className="flex-row items-start gap-lg">
      <View className="flex-1">{look}</View>
      <View className="flex-1">{picker}</View>
    </View>
  ) : (
    <View className="gap-lg">
      {look}
      {picker}
    </View>
  );
}
