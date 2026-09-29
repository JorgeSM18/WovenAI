import { categoryLabel, matchesWardrobeQuery } from '@woven/core';
import { useAuth, useGarments } from '@woven/data';
import {
  Button,
  EmptyStateTemplate,
  GarmentCard,
  SearchBar,
  Skeleton,
  Text,
  ViewModeToggle,
} from '@woven/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { FlatList, useWindowDimensions, View } from 'react-native';

const VIEW_MODES = [
  { value: 'editorial', label: 'Editorial' },
  { value: 'compacto', label: 'Compacto' },
];

// Must match AppLayout's centered column (max-w-5xl) and page padding (p-md).
const MAX_CONTENT_WIDTH = 1024;
const PAGE_PADDING = 32;

/** Web wardrobe (Armario): the user's garments in a responsive grid, with search
 *  and editorial/compact density — the mobile Inventory screen on a wider canvas. */
export function InventoryPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const addGarment = () => {
    void navigate('/garment/new');
  };
  const garments = useGarments(session?.user.id ?? '');
  const items = garments.data ?? [];

  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('editorial');
  const filtered = items.filter((item) => matchesWardrobeQuery(item, query));

  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH) - PAGE_PADDING * 2;
  // Editorial = fewer, larger cards; compact = denser grid. Both adapt to width.
  const columns = Math.max(
    mode === 'compacto' ? 2 : 1,
    Math.floor(contentWidth / (mode === 'compacto' ? 180 : 300)),
  );

  const header = (
    <View className="gap-md">
      <View className="flex-row items-end justify-between gap-md">
        <View className="flex-1 gap-base">
          <Text variant="headline-lg-mobile" className="text-on-surface">
            Tu inventario
          </Text>
          {garments.isSuccess ? (
            <Text variant="body-md" className="text-on-surface-variant">
              {items.length} {items.length === 1 ? 'prenda' : 'prendas'} en tu armario
            </Text>
          ) : null}
        </View>
        <Button label="Añadir prenda" onPress={addGarment} />
      </View>
      {items.length > 0 ? (
        <>
          <SearchBar placeholder="Busca en tu armario…" value={query} onChangeText={setQuery} />
          <ViewModeToggle options={VIEW_MODES} value={mode} onChange={setMode} />
        </>
      ) : null}
    </View>
  );

  if (garments.isPending) {
    return (
      <View className="gap-md p-md">
        {header}
        <View className="flex-row gap-sm">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="aspect-[3/4] flex-1 rounded-lg" />
          ))}
        </View>
      </View>
    );
  }

  if (garments.isError) {
    return (
      <EmptyStateTemplate
        title="No pudimos cargar tu armario"
        description="Revisa tu conexión e inténtalo de nuevo."
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyStateTemplate
        title="Tu armario está vacío"
        description="Sube la foto de una prenda para empezar."
        action={<Button label="Añadir prenda" onPress={addGarment} />}
      />
    );
  }

  return (
    <FlatList
      // Re-mount on column change: FlatList can't change numColumns on the fly.
      key={columns}
      data={filtered}
      numColumns={columns}
      keyExtractor={(item) => item.id}
      contentContainerClassName="gap-sm p-md"
      columnWrapperClassName={columns > 1 ? 'gap-sm' : undefined}
      ListHeaderComponent={<View className="pb-sm">{header}</View>}
      ListEmptyComponent={
        <Text variant="body-md" className="text-on-surface-variant">
          Ninguna prenda coincide con «{query.trim()}».
        </Text>
      }
      renderItem={({ item }) => (
        <View style={{ flex: 1 / columns }}>
          <GarmentCard
            name={item.name}
            category={item.categoryName && categoryLabel(item.categoryName)}
            imageUri={item.thumbnailUrl}
            isFavorite={item.isFavorite}
            onPress={() => {
              void navigate(`/garment/${item.id}`);
            }}
          />
        </View>
      )}
    />
  );
}
