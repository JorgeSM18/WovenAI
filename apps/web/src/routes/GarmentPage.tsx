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
  GarmentDetailView,
  GarmentRowSection,
  Skeleton,
} from '@woven/ui';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ScrollView, View } from 'react-native';

import { pickPhotos, toDraftPhoto } from '../features/photos';
import { useUserId } from '../features/useUserId';

/** Web garment detail (/garment/:id). Going to a similar garment starts from the top. */
export function GarmentPage() {
  const { id = '' } = useParams();
  return <GarmentScreen key={id} id={id} />;
}

function GarmentScreen({ id }: { id: string }) {
  const navigate = useNavigate();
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
  const back = () => void navigate('/inventory');

  if (garment.isError) {
    return (
      <View className="flex-1">
        <FlowHeader title="Prenda" onBack={back} />
        <ErrorState title="No pudimos cargar esta prenda" onRetry={() => void garment.refetch()} />
      </View>
    );
  }
  const data = garment.data;

  const changePhoto = async () => {
    if (!data) return;
    setPhotoError(null);
    const { photos, errors } = await pickPhotos(userId, { multiple: false });
    const photo = photos[0];
    if (!photo) {
      setPhotoError(errors[0] ?? null);
      return;
    }
    try {
      const { readBytes, ...meta } = toDraftPhoto(photo);
      const uploaded = await upload.mutateAsync({
        ...meta,
        userId,
        type: 'original',
        bytes: await readBytes(),
      });
      await replace.mutateAsync({ garment: data, newImageId: uploaded.id });
    } catch (err) {
      console.error('[garment] photo change failed', err);
      setPhotoError('No se pudo cambiar la foto. Inténtalo de nuevo.');
    } finally {
      URL.revokeObjectURL(photo.uri);
    }
  };

  return (
    <View className="flex-1">
      <FlowHeader
        title={data?.name ?? 'Prenda'}
        onBack={back}
        trailing={
          data ? (
            <FavoriteButton
              isFavorite={data.isFavorite}
              onToggle={() => actions.toggleFavorite(data.isFavorite)}
            />
          ) : null
        }
      />
      <ScrollView className="flex-1">
        <View className="w-full max-w-md gap-lg self-center p-md">
          {!data ? (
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
                void navigate('/studio');
              }}
              onEdit={() => void navigate(`/garment/${id}/edit`)}
              onReplacePhoto={() => void changePhoto()}
              onDelete={() => setConfirmingDelete(true)}
            />
          )}
          {similar.length > 0 ? (
            <GarmentRowSection
              title="Se parecen a esta"
              items={similar}
              onOpen={(other) => void navigate(`/garment/${other}`)}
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
        onConfirm={() => actions.deleteGarment(back, () => setConfirmingDelete(false))}
      />
    </View>
  );
}
