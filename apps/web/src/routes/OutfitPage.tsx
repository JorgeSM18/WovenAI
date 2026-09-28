import { useOutfit } from '@woven/data';
import { FlowHeader, OutfitCanvas, Skeleton, Text } from '@woven/ui';
import { useNavigate, useParams } from 'react-router';
import { ScrollView, View } from 'react-native';

/** Web look detail (/outfit/:id). The Studio saves positions on a phone-width
 *  canvas, so the look is shown in a phone-width frame to reproduce it. */
export function OutfitPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const outfit = useOutfit(id);

  return (
    <View className="flex-1">
      <FlowHeader
        title={outfit.data?.name ?? 'Look'}
        onBack={() => {
          void navigate('/outfits');
        }}
      />
      <ScrollView className="flex-1">
        <View className="w-full max-w-md self-center p-md">
          {outfit.isPending ? (
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          ) : outfit.isError ? (
            <Text variant="body-md" className="text-error">
              No pudimos cargar este look.
            </Text>
          ) : (
            <OutfitCanvas
              items={outfit.data.items}
              className="rounded-xl bg-surface-container-lowest"
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}
