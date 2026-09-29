import { categoryLabel, colorLabel, formatLastWorn, seasonLabel, STATUS_LABELS } from '@woven/core';
import { useDeleteGarment, useGarment, useMarkGarmentWorn, useSetFavorite } from '@woven/data';
import {
  FavoriteButton,
  FlowHeader,
  FullScreenFlowTemplate,
  GarmentDetailView,
  Skeleton,
  Text,
} from '@woven/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, View } from 'react-native';

import { useAuth } from '../../src/providers/AuthProvider';

export default function GarmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const garmentId = id ?? '';
  const { session } = useAuth();
  const userId = session?.user.id ?? '';

  const garment = useGarment(garmentId);
  const setFavorite = useSetFavorite(userId);
  const markWorn = useMarkGarmentWorn(userId);
  const remove = useDeleteGarment(userId);

  const confirmDelete = () => {
    Alert.alert('Eliminar prenda', 'Esta prenda se quitará de tu armario.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => remove.mutate(garmentId, { onSuccess: () => router.back() }),
      },
    ]);
  };

  const isFavorite = garment.data?.isFavorite ?? false;

  const header = (
    <FlowHeader
      title={garment.data?.name ?? 'Prenda'}
      onBack={() => router.back()}
      trailing={
        garment.data ? (
          <FavoriteButton
            isFavorite={isFavorite}
            onToggle={() => setFavorite.mutate({ id: garmentId, isFavorite: !isFavorite })}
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
              error={markWorn.isError ? 'No se pudo marcar como usada. Inténtalo de nuevo.' : null}
              isMarkingWorn={markWorn.isPending}
              isDeleting={remove.isPending}
              onMarkWorn={() => markWorn.mutate(garmentId)}
              onDelete={confirmDelete}
            />
          )}
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
