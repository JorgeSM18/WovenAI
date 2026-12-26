import {
  categoryLabel,
  colorLabel,
  formatLastWorn,
  garmentAttributes,
  placeInLook,
} from '@woven/core';
import {
  useGarment,
  useGarmentDetailActions,
  useReplacePhoto,
  useRetryImageWork,
  useSimilarGarments,
  useUploadImage,
} from '@woven/data';
import { useStudioDraft } from '@woven/store';
import {
  ConfirmDialog,
  ErrorState,
  FavoriteButton,
  FlowHeader,
  FullScreenFlowTemplate,
  GarmentDetailView,
  GarmentRowSection,
  Skeleton,
} from '@woven/ui';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { readyToUpload } from '../../src/features/capture/photoFiles';
import { useUserId } from '../../src/providers/useUserId';

export default function GarmentDetailScreen() {
  const { id: garmentId } = useLocalSearchParams<{ id: string }>();
  const id = garmentId ?? '';
  const userId = useUserId();
  const garment = useGarment(id);
  const actions = useGarmentDetailActions(userId, id);
  const similar = useSimilarGarments(userId, id);
  const retryCutout = useRetryImageWork(userId);
  const upload = useUploadImage();
  const replace = useReplacePhoto();
  const startLook = useStudioDraft((state) => state.startNew);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const data = garment.data;

  const changePhoto = async () => {
    if (!data) return;
    setPhotoError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      const asset = result.assets?.[0];
      if (!asset) return;
      const uploaded = await upload.mutateAsync({
        ...(await readyToUpload(asset)),
        userId,
        type: 'original',
      });
      await replace.mutateAsync({ garment: data, newImageId: uploaded.id });
    } catch (err) {
      console.error('[garment] photo change failed', err);
      setPhotoError('No se pudo cambiar la foto. Inténtalo de nuevo.');
    }
  };

  return (
    <FullScreenFlowTemplate
      header={
        <FlowHeader
          title={data?.name ?? 'Prenda'}
          onBack={() => router.back()}
          trailing={
            data ? (
              <FavoriteButton
                isFavorite={data.isFavorite}
                onToggle={() => actions.toggleFavorite(data.isFavorite)}
              />
            ) : null
          }
        />
      }
    >
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="gap-lg p-md">
          {garment.isError ? (
            <ErrorState
              title="No pudimos cargar esta prenda"
              onRetry={() => void garment.refetch()}
            />
          ) : !data ? (
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          ) : (
            <GarmentDetailView
              name={data.name}
              imageUrl={data.imageUrl}
              category={categoryLabel(data.categoryName)}
              color={colorLabel(data.colorName)}
              colorHex={data.colorHex}
              attributes={garmentAttributes(data)}
              lastWorn={formatLastWorn(data.lastWornAt)}
              photo={
                data.processedImageId
                  ? { status: 'ready', showOriginal: data.showOriginal }
                  : { status: data.originalImageId ? 'pending' : 'none' }
              }
              onShowOriginal={actions.setShowOriginal}
              onRetryCutout={retryCutout}
              error={photoError ?? actions.error}
              isMarkingWorn={actions.isMarkingWorn}
              isDeleting={actions.isDeleting}
              isReplacingPhoto={upload.isPending || replace.isPending}
              onMarkWorn={actions.markWorn}
              onCreateLook={() => {
                startLook({ id, at: placeInLook(data.categoryName) });
                router.push('/studio');
              }}
              onEdit={() => router.push(`/garment/${id}/edit`)}
              onReplacePhoto={() => void changePhoto()}
              onDelete={() => setConfirmingDelete(true)}
            />
          )}
          {similar.length > 0 ? (
            <GarmentRowSection
              title="Se parecen a esta"
              items={similar}
              onOpen={(other) => router.push(`/garment/${other}`)}
            />
          ) : null}
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmingDelete}
        title="¿Eliminar esta prenda?"
        message="Se quitará de tu armario y de tus maletas. Los looks donde aparece la conservan."
        confirmLabel="Eliminar"
        destructive
        isBusy={actions.isDeleting}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() =>
          actions.deleteGarment(
            () => router.back(),
            () => setConfirmingDelete(false),
          )
        }
      />
    </FullScreenFlowTemplate>
  );
}
