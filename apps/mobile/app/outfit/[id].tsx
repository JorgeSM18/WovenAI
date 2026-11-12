import { useOutfit } from '@woven/data';
import { FlowHeader, FullScreenFlowTemplate, OutfitCanvas, Skeleton, Text } from '@woven/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

export default function OutfitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const outfit = useOutfit(id ?? '');

  return (
    <FullScreenFlowTemplate
      header={<FlowHeader title={outfit.data?.name ?? 'Look'} onBack={() => router.back()} />}
    >
      <View className="flex-1 bg-surface-container-lowest">
        {outfit.isPending ? (
          <View className="p-md">
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          </View>
        ) : outfit.isError ? (
          <View className="p-md">
            <Text variant="body-md" className="text-error">
              No pudimos cargar este look.
            </Text>
          </View>
        ) : (
          <OutfitCanvas items={outfit.data.items} className="flex-1" />
        )}
      </View>
    </FullScreenFlowTemplate>
  );
}
