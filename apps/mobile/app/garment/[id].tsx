import { categoryLabel, colorLabel, formatLastWorn, seasonLabel, STATUS_LABELS } from '@woven/core';
import { useGarment, useGarmentDetailActions } from '@woven/data';
import {
  ConfirmDialog,
  FavoriteButton,
  FlowHeader,
  FullScreenFlowTemplate,
  GarmentDetailView,
  Skeleton,
  Text,
} from '@woven/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useAuth } from '../../src/providers/AuthProvider';

export default function GarmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const garmentId = id ?? '';
  const { session } = useAuth();
  const garment = useGarment(garmentId);
  const actions = useGarmentDetailActions(session?.user.id ?? '', garmentId);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const isFavorite = garment.data?.isFavorite ?? false;

  const header = (
    <FlowHeader
      title={garment.data?.name ?? 'Prenda'}
      onBack={() => router.back()}
      trailing={
        garment.data ? (
          <FavoriteButton
            isFavorite={isFavorite}
            onToggle={() => actions.toggleFavorite(isFavorite)}
          />
        ) : null
      }
    />
  );

  return (
    <FullScreenFlowTemplate header={header}>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="p-md">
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
