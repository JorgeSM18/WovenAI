import { categoryLabel, matchesWardrobeQuery } from '@woven/core';
import { useGarments } from '@woven/data';
import {
  AppHeader,
  EmptyStateTemplate,
  ErrorState,
  Fab,
  GarmentCard,
  Icon,
  ListSkeleton,
  SearchBar,
  Text,
  ViewModeToggle,
} from '@woven/ui';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { ProfileHeaderButton } from '../../src/components/ProfileHeaderButton';
import { useAuth } from '../../src/providers/AuthProvider';

const VIEW_MODES = [
  { value: 'editorial', label: 'Editorial' },
  { value: 'compacto', label: 'Compacto' },
];

export default function InventoryScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const garments = useGarments(userId);
  const items = garments.data ?? [];

  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('editorial');
  const filtered = items.filter((item) => matchesWardrobeQuery(item, query));

  const isEmpty = garments.isSuccess && items.length === 0;
  const { width } = useWindowDimensions();
  // Editorial keeps single big cards; compact adapts its column count to width
  // so tablets don't stretch two cards across the screen.
  const columns = mode === 'compacto' ? Math.max(2, Math.floor(width / 200)) : 1;

  return (
    <View className="flex-1 bg-background">
      <AppHeader trailing={<ProfileHeaderButton />} />

      <View className="gap-md px-md pt-md">
        <View className="gap-base">
          <Text variant="headline-lg-mobile" className="text-on-surface">
            Tu inventario
          </Text>
          {garments.isSuccess ? (
            <Text variant="body-md" className="text-on-surface-variant">
              {items.length} {items.length === 1 ? 'prenda' : 'prendas'} en tu armario
            </Text>
          ) : null}
        </View>
        {items.length > 0 ? (
          <>
            <SearchBar placeholder="Busca en tu armario…" value={query} onChangeText={setQuery} />
            <ViewModeToggle options={VIEW_MODES} value={mode} onChange={setMode} />
          </>
        ) : null}
      </View>

      {garments.isPending ? (
        <ListSkeleton variant="garments" />
      ) : garments.isError ? (
        <ErrorState title="No pudimos cargar tu armario" onRetry={() => void garments.refetch()} />
      ) : isEmpty ? (
        <EmptyStateTemplate
          title="Tu armario está vacío"
          description="Pulsa el botón + para añadir tu primera prenda."
        />
      ) : filtered.length === 0 ? (
        <View className="p-md">
          <Text variant="body-md" className="text-on-surface-variant">
            Ninguna prenda coincide con «{query.trim()}».
          </Text>
        </View>
      ) : (
        <FlashList
          key={`${mode}-${columns}`}
          data={filtered}
          numColumns={columns}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 8 }}
          refreshing={garments.isRefetching}
          onRefresh={() => void garments.refetch()}
          renderItem={({ item }) => (
            <View className="p-xs" style={{ flex: 1 / columns }}>
              <GarmentCard
                name={item.name}
                category={item.categoryName && categoryLabel(item.categoryName)}
                imageUri={item.thumbnailUrl}
                isFavorite={item.isFavorite}
                onPress={() => router.push(`/garment/${item.id}`)}
              />
            </View>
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
