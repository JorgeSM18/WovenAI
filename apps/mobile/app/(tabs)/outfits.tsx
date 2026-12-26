import { useOutfits } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import {
  AppHeader,
  Button,
  EmptyStateTemplate,
  ErrorState,
  Fab,
  Icon,
  ListSkeleton,
  OutfitCard,
  ScreenHeader,
} from '@woven/ui';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import { ProfileHeaderButton } from '../../src/components/ProfileHeaderButton';
import { useUserId } from '../../src/providers/useUserId';

const openStudio = () => {
  useStudioDraft.getState().startNew();
  router.push('/studio');
};

export default function OutfitsScreen() {
  const userId = useUserId();
  const outfits = useOutfits(userId);
  const items = outfits.data ?? [];
  const isEmpty = outfits.isSuccess && items.length === 0;
  const { width } = useWindowDimensions();
  const columns = Math.max(2, Math.floor(width / 200));

  return (
    <View className="flex-1 bg-background">
      <AppHeader trailing={<ProfileHeaderButton />} />

      <View className="px-margin-mobile py-sm">
        <ScreenHeader
          title="Tus looks"
          subtitle={
            outfits.isSuccess
              ? `${items.length} ${items.length === 1 ? 'look guardado' : 'looks guardados'}`
              : null
          }
        />
      </View>

      {outfits.isPending ? (
        <View className="px-margin-mobile">
          <ListSkeleton variant="outfits" />
        </View>
      ) : outfits.isError ? (
        <ErrorState title="No pudimos cargar tus looks" onRetry={() => void outfits.refetch()} />
      ) : isEmpty ? (
        <EmptyStateTemplate
          title="Aún no tienes looks"
          description="Combina tus prendas en el Estudio y guarda tu primer look."
          action={<Button label="Crear un look" onPress={openStudio} />}
        />
      ) : (
        <FlashList
          key={columns}
          data={items}
          numColumns={columns}
          keyExtractor={(item) => item.id}
          // Room at the end so the add button never covers the last row.
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 112 }}
          refreshing={outfits.isRefetching}
          onRefresh={() => void outfits.refetch()}
          renderItem={({ item }) => (
            <View className="p-xs" style={{ flex: 1 / columns }}>
              <OutfitCard
                name={item.name}
                items={item.items}
                score={item.matchScore}
                onPress={() => router.push(`/outfit/${item.id}`)}
              />
            </View>
          )}
        />
      )}

      <View className="absolute bottom-lg right-md">
        <Fab
          icon={<Icon name="plus" size={24} className="text-on-primary" />}
          accessibilityLabel="Crear look"
          onPress={openStudio}
        />
      </View>
    </View>
  );
}
