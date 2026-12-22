import {
  categoryLabel,
  colorLabel,
  NO_FILTER,
  SEASONS,
  WARDROBE_SORTS,
  type ViewDensity,
  type WardrobeFilter,
  type WardrobeRow as Row,
} from '@woven/core';
import { memo, useState } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Chip } from '../atoms/Chip';
import { Text } from '../atoms/Text';
import { CollectionChipRow } from '../molecules/CollectionChipRow';
import { GarmentCard } from '../molecules/GarmentCard';
import { SearchBar } from '../molecules/SearchBar';
import { ViewModeToggle } from '../molecules/ViewModeToggle';

const DENSITIES: { value: ViewDensity; label: string }[] = [
  { value: 'editorial', label: 'Editorial' },
  { value: 'compact', label: 'Compacta' },
  { value: 'categories', label: 'Categorías' },
];
const ALL = '__all__';
const NEW = '__new__';

export type WardrobeControlsProps = {
  query: string;
  onQueryChange: (query: string) => void;
  isSearching?: boolean;
  density: ViewDensity;
  onDensityChange: (density: ViewDensity) => void;
  collections: { id: string; name: string }[];
  collectionId: string | null;
  onSelectCollection: (id: string | null) => void;
  onNewCollection: () => void;
  onEditCollection: (id: string) => void;
  filter: WardrobeFilter;
  onFilterChange: (filter: WardrobeFilter) => void;
  /** Stored names present in the wardrobe: only useful filters are offered. */
  categoryNames: string[];
  colorNames: string[];
};

/** Inventory toolbar: search, density, collections and filters. */
export function WardrobeControls({
  query,
  onQueryChange,
  isSearching = false,
  density,
  onDensityChange,
  collections,
  collectionId,
  onSelectCollection,
  onNewCollection,
  onEditCollection,
  filter,
  onFilterChange,
  categoryNames,
  colorNames,
}: WardrobeControlsProps) {
  const [open, setOpen] = useState(false);
  const active =
    [filter.category, filter.color, filter.season].filter(Boolean).length +
    (filter.favorites ? 1 : 0) +
    (filter.sort === NO_FILTER.sort ? 0 : 1);
  const pick = (key: 'category' | 'color', value: string) =>
    onFilterChange({ ...filter, [key]: filter[key] === value ? null : value });

  return (
    <View className="gap-sm">
      <SearchBar
        placeholder="Busca algo para una cena con lluvia…"
        value={query}
        onChangeText={onQueryChange}
        maxLength={200}
      />
      {isSearching ? (
        <Text
          variant="label-sm"
          className="text-on-surface-variant"
          accessibilityLiveRegion="polite"
        >
          Buscando también prendas parecidas…
        </Text>
      ) : null}
      <ViewModeToggle
        options={DENSITIES}
        value={density}
        onChange={(value) =>
          onDensityChange(DENSITIES.find((option) => option.value === value)?.value ?? 'editorial')
        }
      />
      <CollectionChipRow
        items={[
          { value: ALL, label: 'Todo' },
          ...collections.map(({ id, name }) => ({ value: id, label: name })),
          { value: NEW, label: '+ Colección' },
        ]}
        selected={collectionId ?? ALL}
        onSelect={(value) => {
          if (value === NEW) onNewCollection();
          else onSelectCollection(value === ALL ? null : value);
        }}
      />
      <View className="flex-row flex-wrap gap-sm">
        <Chip
          label={active > 0 ? `Filtros (${active})` : 'Filtros'}
          accessibilityState={{ expanded: open }}
          selected={active > 0}
          onPress={() => setOpen(!open)}
        />
        {active > 0 ? (
          <Chip label="Quitar filtros" onPress={() => onFilterChange(NO_FILTER)} />
        ) : null}
        {collectionId ? (
          <Chip label="Editar colección" onPress={() => onEditCollection(collectionId)} />
        ) : null}
      </View>
      {open ? (
        <View className="gap-sm rounded-xl bg-surface-container-low p-sm">
          <CollectionChipRow
            items={[
              { value: 'favorites', label: 'Favoritas' },
              ...categoryNames.map((name) => ({ value: name, label: categoryLabel(name) })),
            ]}
            selected={[filter.favorites && 'favorites', filter.category].filter(
              (value): value is string => Boolean(value),
            )}
            onSelect={(value) =>
              value === 'favorites'
                ? onFilterChange({ ...filter, favorites: !filter.favorites })
                : pick('category', value)
            }
          />
          <CollectionChipRow
            items={colorNames.map((name) => ({ value: name, label: colorLabel(name) }))}
            selected={filter.color}
            onSelect={(value) => pick('color', value)}
          />
          <CollectionChipRow
            items={SEASONS}
            selected={filter.season}
            onSelect={(value) => {
              const season = SEASONS.find((option) => option.value === value)?.value ?? null;
              onFilterChange({ ...filter, season: filter.season === season ? null : season });
            }}
          />
          <Text variant="label-caps" className="text-on-surface-variant">
            Ordenar por
          </Text>
          <CollectionChipRow
            items={WARDROBE_SORTS}
            selected={filter.sort}
            onSelect={(value) => {
              const sort = WARDROBE_SORTS.find((option) => option.value === value)?.value;
              if (sort) onFilterChange({ ...filter, sort });
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

type WardrobeRowItem = {
  id: string;
  name: string;
  categoryName: string;
  thumbnailUrl: string | null;
  isFavorite: boolean;
};

/** One row of the wardrobe list: a group title or `columns` garments. */
export const WardrobeRow = memo(function WardrobeRow({
  row,
  columns,
  density,
  onOpen,
}: {
  row: Row<WardrobeRowItem>;
  columns: number;
  density: ViewDensity;
  /** Stable reference, so rows don't render again. */
  onOpen: (id: string) => void;
}) {
  if (row.type === 'header') {
    return (
      <Text variant="title-sm" className="pt-sm text-on-surface" accessibilityRole="header">
        {row.title}
      </Text>
    );
  }
  return (
    <View className="flex-row gap-sm">
      {Array.from({ length: columns }, (_, index) => {
        const item = row.items[index];
        return (
          <View key={index} className="flex-1">
            {item ? (
              <GarmentCard
                name={item.name}
                category={categoryLabel(item.categoryName)}
                compact={density !== 'editorial'}
                imageUri={item.thumbnailUrl}
                isFavorite={item.isFavorite}
                onPress={() => onOpen(item.id)}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
});

/** Nothing matches the search or the filters, or the collection is empty. */
export function NoMatches({ text, onClear }: { text: string; onClear: () => void }) {
  return (
    <View className="items-start gap-sm">
      <Text variant="body-md" className="text-on-surface-variant">
        {text}
      </Text>
      <Button label="Ver todo el armario" variant="secondary" onPress={onClear} />
    </View>
  );
}
