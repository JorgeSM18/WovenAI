import { useGarmentDraft, useImageUrl } from '@woven/data';
import { useImportQueue, usePendingUploads } from '@woven/store';
import { FlowHeader, FullScreenFlowTemplate, GarmentForm, Text } from '@woven/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { useAuth } from '../src/providers/AuthProvider';

/**
 * Review & create a garment (T-0406 manual / T-0407). Handles three sources:
 * a single online capture (params.imageId), an offline capture (params.offline —
 * the image upload is deferred and enqueued), and the import queue (T-0409 —
 * reviewed one item at a time). Form state, AI suggestion and save live in
 * useGarmentDraft (shared with web); this screen adds the mobile queues.
 */
export default function GarmentReviewScreen() {
  const params = useLocalSearchParams<{
    imageId?: string;
    uri?: string;
    offline?: string;
    width?: string;
    height?: string;
  }>();
  const { session } = useAuth();
  const userId = session?.user.id ?? '';

  const importItem = useImportQueue((state) => state.items[0]);
  const importCount = useImportQueue((state) => state.items.length);
  const dequeueImport = useImportQueue((state) => state.dequeue);
  const enqueuePending = usePendingUploads((state) => state.enqueue);

  const imageId = importItem?.imageId ?? params.imageId ?? null;
  const previewUri = importItem?.uri ?? params.uri ?? null;
  const isOffline = params.offline === '1' && !importItem;

  const draft = useGarmentDraft(userId, imageId);
  const cutoutUrl = useImageUrl(draft.processedImageId);

  const save = async () => {
    const newGarmentId = await draft.save();
    if (!newGarmentId) return;

    // Its cutout, if still missing, is produced in the background (usePendingCutouts).
    if (isOffline && params.uri) {
      enqueuePending({
        id: `${Date.now()}-${Math.random()}`,
        garmentId: newGarmentId,
        uri: params.uri,
        type: 'original',
        mime: 'image/jpeg',
        width: Number(params.width ?? 0),
        height: Number(params.height ?? 0),
      });
    }

    if (importItem) {
      dequeueImport();
      if (importCount > 1) {
        draft.reset();
        return;
      }
    }
    router.replace('/home');
  };

  const header = (
    <FlowHeader
      title={importCount > 1 ? `Nueva prenda (quedan ${importCount})` : 'Nueva prenda'}
      onBack={() => {
        // Abandoned: drop this photo and the rest of the import, files included.
        const rest = useImportQueue.getState().items.map((item) => item.imageId);
        draft.discard(rest.filter((id) => id !== imageId));
        useImportQueue.getState().clear();
        router.back();
      }}
    />
  );

  return (
    <FullScreenFlowTemplate header={header}>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="p-md">
          <GarmentForm
            previewUri={cutoutUrl.data ?? previewUri}
            categories={draft.categories}
            colors={draft.colors}
            name={draft.name}
            onNameChange={draft.setName}
            categoryId={draft.categoryId}
            onCategoryChange={draft.setCategoryId}
            colorId={draft.colorId}
            onColorChange={draft.setColorId}
            season={draft.season}
            onSeasonChange={draft.setSeason}
            onSuggest={
              imageId
                ? () => {
                    void draft.suggest();
                  }
                : undefined
            }
            isSuggesting={draft.isSuggesting}
            suggestError={draft.suggestError}
            notice={
              isOffline ? (
                <Text variant="body-md" className="text-on-surface-variant">
                  Estás sin conexión — la foto se subirá automáticamente cuando vuelvas a
                  conectarte.
                </Text>
              ) : null
            }
            canSave={draft.canSave}
            isSaving={draft.isSaving}
            saveError={draft.saveError}
            onSave={() => {
              void save();
            }}
          />
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
