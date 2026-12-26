import { useOutfits } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import {
  Button,
  EmptyStateTemplate,
  ErrorState,
  ListSkeleton,
  OutfitCard,
  ScreenHeader,
} from '@woven/ui';
import { useNavigate } from 'react-router';
import { FlatList, View } from 'react-native';

import { PAGE, useContentWidth } from '../features/layout';
import { useUserId } from '../features/useUserId';

const GAP = 16; // gap-sm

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

  const contentWidth = useContentWidth();
  const columns = Math.max(2, Math.floor(contentWidth / 240));
  // Explicit, so an incomplete last row doesn't stretch its cards.
  const cardWidth = (contentWidth - GAP * (columns - 1)) / columns;

  const header = (
    <View className="pb-xs">
      <ScreenHeader
        title="Tus looks"
        subtitle={
          outfits.isSuccess
            ? `${items.length} ${items.length === 1 ? 'look guardado' : 'looks guardados'}`
            : null
        }
        action={<Button label="Crear un look" onPress={openStudio} />}
      />
    </View>
  );

  if (outfits.isPending) {
    return (
      <View className={`gap-md ${PAGE}`}>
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
      contentContainerClassName={`gap-sm ${PAGE}`}
      columnWrapperClassName="gap-sm"
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <View style={{ width: cardWidth }} className="pb-xs">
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
