import { useOutfits } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import { Button, EmptyStateTemplate, ErrorState, ListSkeleton, OutfitCard, Text } from '@woven/ui';
import { useNavigate } from 'react-router';
import { FlatList, useWindowDimensions, View } from 'react-native';

import { useUserId } from '../features/useUserId';

// Must match AppLayout's centered column (max-w-5xl) and page padding (p-md).
const MAX_CONTENT_WIDTH = 1024;
const PAGE_PADDING = 32;

/** Web Looks: the user's saved outfits as a mosaic grid, and the entry to the Studio. */
export function OutfitsPage() {
  const navigate = useNavigate();
  const startNew = useStudioDraft((state) => state.startNew);
  const openStudio = () => {
    startNew();
    void navigate('/studio');
  };
  const outfits = useOutfits(useUserId());
  const items = outfits.data ?? [];

  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH) - PAGE_PADDING * 2;
  const columns = Math.max(2, Math.floor(contentWidth / 220));

  const header = (
    <View className="flex-row items-end justify-between gap-md pb-sm">
      <View className="flex-1 gap-base">
        <Text variant="headline-lg-mobile" className="text-on-surface" accessibilityRole="header">
          Tus looks
        </Text>
        {outfits.isSuccess ? (
          <Text variant="body-md" className="text-on-surface-variant">
            {items.length} {items.length === 1 ? 'look guardado' : 'looks guardados'}
          </Text>
        ) : null}
      </View>
      <Button label="Crear un look" onPress={openStudio} />
    </View>
  );

  if (outfits.isPending) {
    return (
      <View className="gap-md p-md">
        {header}
        <ListSkeleton variant="outfits" />
      </View>
    );
  }

  if (outfits.isError) {
    return (
      <ErrorState title="No pudimos cargar tus looks" onRetry={() => void outfits.refetch()} />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyStateTemplate
        title="Aún no tienes looks"
        description="Combina tus prendas en el Estudio y guarda tu primer look."
        action={<Button label="Crear un look" onPress={openStudio} />}
      />
    );
  }

  return (
    <FlatList
      // Re-mount on column change: FlatList can't change numColumns on the fly.
      key={columns}
      data={items}
      numColumns={columns}
      keyExtractor={(item) => item.id}
      contentContainerClassName="gap-sm p-md"
      columnWrapperClassName="gap-sm"
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <View style={{ flex: 1 / columns }}>
          <OutfitCard
            name={item.name}
            items={item.items}
            score={item.matchScore}
            onPress={() => {
              void navigate(`/outfit/${item.id}`);
            }}
          />
        </View>
      )}
    />
  );
}
