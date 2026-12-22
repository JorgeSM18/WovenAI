import { wardrobeColumns, wardrobeRows } from '@woven/core';
import { useWardrobeView } from '@woven/data';
import {
  Button,
  EmptyStateTemplate,
  ErrorState,
  InsightBanner,
  ListSkeleton,
  NoMatches,
  Text,
  WardrobeControls,
  WardrobeRow,
} from '@woven/ui';
import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { FlatList, useWindowDimensions, View } from 'react-native';

import { useUserId } from '../features/useUserId';

// Must match AppLayout's centered column (max-w-5xl) and page padding (p-md).
const MAX_CONTENT_WIDTH = 1024;
const PAGE_PADDING = 32;

/** Web wardrobe (Armario): search, collections, filters and three densities. */
export function InventoryPage() {
  const userId = useUserId();
  const navigate = useNavigate();
  const view = useWardrobeView(userId);
  const { garments, matches, related, density, collections, collection } = view;
  const items = garments.data ?? [];

  const { width } = useWindowDimensions();
  const columns = wardrobeColumns(Math.min(width, MAX_CONTENT_WIDTH) - PAGE_PADDING * 2, density);
  const rows = useMemo(
    () => wardrobeRows(matches, related, density, columns),
    [matches, related, density, columns],
  );
  const open = useCallback((id: string) => void navigate(`/garment/${id}`), [navigate]);
  const addGarment = () => void navigate('/garment/new');
  const proposal = collections.suggested[0];

  if (garments.isError) {
    return (
      <ErrorState title="No pudimos cargar tu armario" onRetry={() => void garments.refetch()} />
    );
  }
  if (garments.isSuccess && items.length === 0) {
    return (
      <EmptyStateTemplate
        title="Tu armario está vacío"
        description="Sube la foto de una prenda para empezar."
        action={<Button label="Añadir prendas" onPress={addGarment} />}
      />
    );
  }

  const header = (
    <View className="gap-md pb-sm">
      <View className="flex-row flex-wrap items-end justify-between gap-md">
        <View className="gap-base">
          <Text variant="headline-lg-mobile" className="text-on-surface" accessibilityRole="header">
            Tu inventario
          </Text>
          {garments.isSuccess ? (
            <Text variant="body-md" className="text-on-surface-variant">
              {items.length} {items.length === 1 ? 'prenda' : 'prendas'} en tu armario
            </Text>
          ) : null}
        </View>
        <Button label="Añadir prendas" onPress={addGarment} />
      </View>
      <WardrobeControls
        query={view.query}
        onQueryChange={view.setQuery}
        isSearching={view.isSearching}
        density={density}
        onDensityChange={view.setDensity}
        collections={collections.collections}
        collectionId={collection?.id ?? null}
        onSelectCollection={view.setCollectionId}
        onNewCollection={() => void navigate('/collection/new')}
        onEditCollection={(id) => void navigate(`/collection/${id}`)}
        filter={view.filter}
        onFilterChange={view.setFilter}
        categoryNames={[...new Set(items.map((item) => item.categoryName))]}
        colorNames={[...new Set(items.map((item) => item.colorName))]}
      />
      {proposal && !collection && !view.query ? (
        <InsightBanner
          text={`Tienes ${proposal.garmentIds.length} prendas para una colección «${proposal.name}».`}
          actionLabel="Crear colección"
          isBusy={collections.isSaving}
          onAction={() =>
            collections.save(null, { ...proposal, isSuggested: true }, view.setCollectionId)
          }
        />
      ) : null}
      {collections.error ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {collections.error}
        </Text>
      ) : null}
    </View>
  );

  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.key}
      contentContainerClassName="gap-sm p-md"
      ListHeaderComponent={header}
      ListEmptyComponent={
        garments.isPending || view.isSearching ? (
          <ListSkeleton variant="garments" />
        ) : (
          <NoMatches
            text={
              collection && collection.garmentIds.length === 0
                ? 'Esta colección está vacía. Edítala para añadir prendas.'
                : 'Ninguna prenda coincide con lo que buscas.'
            }
            onClear={view.clear}
          />
        )
      }
      renderItem={({ item }) => (
        <WardrobeRow row={item} columns={columns} density={density} onOpen={open} />
      )}
    />
  );
}
