import { useAuth, useOutfits } from '@woven/data';
import { EmptyStateTemplate, OutfitCard, Skeleton, Text } from '@woven/ui';
import { useNavigate } from 'react-router';
import { FlatList, useWindowDimensions, View } from 'react-native';

// Must match AppLayout's centered column (max-w-5xl) and page padding (p-md).
const MAX_CONTENT_WIDTH = 1024;
const PAGE_PADDING = 32;

/** Web Looks: the user's saved outfits as a mosaic grid. Creating looks (the
 *  Studio) is still mobile-only. */
export function OutfitsPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const outfits = useOutfits(session?.user.id ?? '');
  const items = outfits.data ?? [];

  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH) - PAGE_PADDING * 2;
  const columns = Math.max(2, Math.floor(contentWidth / 220));

  const header = (
    <View className="gap-base pb-sm">
      <Text variant="headline-lg-mobile" className="text-on-surface">
        Tus looks
      </Text>
      {outfits.isSuccess ? (
        <Text variant="body-md" className="text-on-surface-variant">
          {items.length} {items.length === 1 ? 'look guardado' : 'looks guardados'}
        </Text>
      ) : null}
    </View>
  );

  if (outfits.isPending) {
    return (
      <View className="gap-md p-md">
        {header}
        <View className="flex-row gap-sm">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="aspect-square flex-1 rounded-lg" />
          ))}
        </View>
      </View>
    );
  }

  if (outfits.isError) {
    return (
      <EmptyStateTemplate
        title="No pudimos cargar tus looks"
        description="Revisa tu conexión e inténtalo de nuevo."
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyStateTemplate
        title="Aún no tienes looks"
        description="Combina tus prendas en el Estudio de la app móvil y guarda tu primer look."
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
            previewUrls={item.previewUrls}
            onPress={() => {
              void navigate(`/outfit/${item.id}`);
            }}
          />
        </View>
      )}
    />
  );
}
