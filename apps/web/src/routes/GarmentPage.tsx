import { categoryLabel, colorLabel, formatLastWorn, seasonLabel, STATUS_LABELS } from '@woven/core';
import {
  useAuth,
  useDeleteGarment,
  useGarment,
  useMarkGarmentWorn,
  useSetFavorite,
} from '@woven/data';
import {
  ConfirmDialog,
  FavoriteButton,
  FlowHeader,
  GarmentDetailView,
  Skeleton,
  Text,
} from '@woven/ui';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ScrollView, View } from 'react-native';

/** Web garment detail (/garment/:id): same body as mobile, in a centered column
 *  so the image doesn't stretch across wide screens. */
export function GarmentPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const userId = session?.user.id ?? '';

  const garment = useGarment(id);
  const setFavorite = useSetFavorite(userId);
  const markWorn = useMarkGarmentWorn(userId);
  const remove = useDeleteGarment(userId);

  const back = () => {
    void navigate('/inventory');
  };

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const actionError = markWorn.isError
    ? 'No se pudo marcar como usada. Inténtalo de nuevo.'
    : remove.isError
      ? 'No se pudo eliminar la prenda. Inténtalo de nuevo.'
      : null;

  const isFavorite = garment.data?.isFavorite ?? false;

  return (
    <View className="flex-1">
      <FlowHeader
        title={garment.data?.name ?? 'Prenda'}
        onBack={back}
        trailing={
          garment.data ? (
            <FavoriteButton
              isFavorite={isFavorite}
              onToggle={() => setFavorite.mutate({ id, isFavorite: !isFavorite })}
            />
          ) : null
        }
      />
      <ScrollView className="flex-1">
        <View className="w-full max-w-md self-center p-md">
          {garment.isPending ? (
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
          ) : garment.isError ? (
            <Text variant="body-md" className="text-error">
              No pudimos cargar esta prenda.
            </Text>
          ) : (
            <GarmentDetailView
              name={garment.data.name}
              imageUrl={garment.data.imageUrl}
              category={categoryLabel(garment.data.categoryName)}
              color={colorLabel(garment.data.colorName)}
              colorHex={garment.data.colorHex}
              season={garment.data.season && seasonLabel(garment.data.season)}
              status={STATUS_LABELS[garment.data.status]}
              lastWorn={formatLastWorn(garment.data.lastWornAt)}
              error={actionError}
              isMarkingWorn={markWorn.isPending}
              isDeleting={remove.isPending}
              onMarkWorn={() => markWorn.mutate(id)}
              onDelete={() => setConfirmingDelete(true)}
            />
          )}
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmingDelete}
        title="¿Eliminar esta prenda?"
        message="Se quitará de tu armario. Los looks y viajes donde aparece la conservan."
        confirmLabel="Eliminar"
        destructive
        isBusy={remove.isPending}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() =>
          remove.mutate(id, {
            onSuccess: back,
            onSettled: () => setConfirmingDelete(false),
          })
        }
      />
    </View>
  );
}
