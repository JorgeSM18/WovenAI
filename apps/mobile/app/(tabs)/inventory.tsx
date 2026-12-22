import { wardrobeColumns, wardrobeRows } from '@woven/core';
import { useWardrobeView } from '@woven/data';
import {
  AppHeader,
  EmptyStateTemplate,
  ErrorState,
  Fab,
  Icon,
  InsightBanner,
  ListSkeleton,
  NoMatches,
  Text,
  WardrobeControls,
  WardrobeRow,
} from '@woven/ui';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { ProfileHeaderButton } from '../../src/components/ProfileHeaderButton';
import { useUserId } from '../../src/providers/useUserId';

const PAGE_PADDING = 16;
const openGarment = (id: string) => router.push(`/garment/${id}`);
const Separator = () => <View className="h-sm" />;

/** Wardrobe (Armario): search, collections, filters and three densities. */
export default function InventoryScreen() {
  const view = useWardrobeView(useUserId());
  const { garments, matches, related, density, collections, collection } = view;
  const items = garments.data ?? [];

  const { width } = useWindowDimensions();
  const columns = wardrobeColumns(width - PAGE_PADDING * 2, density);
  const rows = useMemo(
    () => wardrobeRows(matches, related, density, columns),
    [matches, related, density, columns],
  );
  const proposal = collections.suggested[0];
  const isEmpty = garments.isSuccess && items.length === 0;

  const header = (
    <View className="gap-md pb-sm">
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
      <WardrobeControls
        query={view.query}
        onQueryChange={view.setQuery}
        isSearching={view.isSearching}
        density={density}
        onDensityChange={view.setDensity}
        collections={collections.collections}
        collectionId={collection?.id ?? null}
        onSelectCollection={view.setCollectionId}
        onNewCollection={() => router.push('/collection-form')}
        onEditCollection={(id) => router.push({ pathname: '/collection-form', params: { id } })}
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
    <View className="flex-1 bg-background">
      <AppHeader trailing={<ProfileHeaderButton />} />

      {garments.isError ? (
        <ErrorState title="No pudimos cargar tu armario" onRetry={() => void garments.refetch()} />
      ) : isEmpty ? (
        <EmptyStateTemplate
          title="Tu armario está vacío"
          description="Pulsa el botón + para añadir tu primera prenda."
        />
      ) : (
        <FlashList
          data={rows}
          extraData={`${density}-${columns}`}
          keyExtractor={(row) => row.key}
          // Room at the end so the add button never covers the last row.
          contentContainerStyle={{ padding: PAGE_PADDING, paddingBottom: 112 }}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={header}
          ItemSeparatorComponent={Separator}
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
          refreshing={garments.isRefetching}
          onRefresh={() => void garments.refetch()}
          renderItem={({ item }) => (
            <WardrobeRow row={item} columns={columns} density={density} onOpen={openGarment} />
          )}
        />
      )}

      <View className="absolute bottom-lg right-md">
        <Fab
          icon={<Icon name="plus" size={24} className="text-on-primary" />}
          accessibilityLabel="Añadir prenda"
          onPress={() => router.push('/capture')}
        />
      </View>
    </View>
  );
}
