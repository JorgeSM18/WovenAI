import { categoryLabel, colorLabel, formatLastWorn, seasonLabel, STATUS_LABELS } from '@woven/core';
import { useAuth, useGarment, useGarmentDetailActions } from '@woven/data';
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
  const garment = useGarment(id);
  const actions = useGarmentDetailActions(session?.user.id ?? '', id);

  const back = () => {
    void navigate('/inventory');
  };

  const [confirmingDelete, setConfirmingDelete] = useState(false);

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
              onToggle={() => actions.toggleFavorite(isFavorite)}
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
              error={actions.error}
              isMarkingWorn={actions.isMarkingWorn}
              isDeleting={actions.isDeleting}
              onMarkWorn={actions.markWorn}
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
        isBusy={actions.isDeleting}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => actions.deleteGarment(back, () => setConfirmingDelete(false))}
      />
    </View>
  );
}
