import { formatTripRange } from '@woven/core';
import {
  useDeleteTrip,
  useGarments,
  useOutfits,
  useSetTripDayOutfit,
  useToggleTripGarment,
  useTripOverview,
  useTripPlanner,
} from '@woven/data';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FlowHeader,
  FullScreenFlowTemplate,
  Skeleton,
  Text,
  TripDayRow,
  TripPackingSection,
  TripPlanSection,
} from '@woven/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useUserId } from '../../src/providers/useUserId';

/** Trip detail: luggage and a look per day with its forecast. */
export default function TripDetailScreen() {
  const { id: tripId } = useLocalSearchParams<{ id: string }>();
  const id = tripId ?? '';
  const userId = useUserId();
  const { trip, days, packedIds, insight } = useTripOverview(userId, id);
  const planner = useTripPlanner(userId, id);
  const wardrobe = useGarments(userId);
  const outfits = useOutfits(userId);
  const togglePacked = useToggleTripGarment(id);
  const setDayOutfit = useSetTripDayOutfit(id);
  const remove = useDeleteTrip();
  const [confirming, setConfirming] = useState(false);
  const back = () => router.back();
  const withLook = days.filter((day) => day.outfit).length;

  return (
    <FullScreenFlowTemplate header={<FlowHeader onBack={back} />}>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="gap-md px-margin-mobile py-gutter">
          {trip.isError ? (
            <ErrorState title="No pudimos cargar este viaje" onRetry={() => void trip.refetch()} />
          ) : !trip.data ? (
            <Skeleton className="h-24 w-full rounded-lg" />
          ) : (
            <>
              <View className="gap-base">
                <Text variant="headline-lg" className="text-on-surface" accessibilityRole="header">
                  {trip.data.destination}
                </Text>
                <Text variant="body-md" className="text-on-surface">
                  {formatTripRange(
                    trip.data.startDate,
                    trip.data.endDate,
                    new Date().getFullYear(),
                  )}
                </Text>
                <Text variant="body-md" className="text-on-surface-variant">
                  {withLook} de {days.length} {days.length === 1 ? 'día' : 'días'} con look ·{' '}
                  {packedIds.size} {packedIds.size === 1 ? 'prenda' : 'prendas'} en la maleta
                </Text>
                {days.length > 0 && days.every((day) => !day.forecast) ? (
                  <Text variant="body-md" className="text-on-surface-variant">
                    La previsión del tiempo aparece unos 15 días antes del viaje.
                  </Text>
                ) : null}
              </View>

              <TripPlanSection
                view={planner.view}
                canGenerate={planner.canGenerate}
                onGenerate={planner.generate}
                onApply={planner.applyPlan}
                onDiscard={planner.discard}
                isApplying={planner.isApplying}
                applyError={planner.applyError}
              />

              <TripPackingSection
                garments={wardrobe.data ?? []}
                packedIds={packedIds}
                insight={insight}
                error={
                  togglePacked.isError ? 'No se pudo cambiar la maleta. Inténtalo de nuevo.' : null
                }
                onToggle={(garmentId, packed) => togglePacked.mutate({ garmentId, packed })}
              />

              <View className="gap-sm">
                <Text variant="headline-md" className="text-on-surface" accessibilityRole="header">
                  Un look por día
                </Text>
                {setDayOutfit.isError ? (
                  <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
                    No se pudo cambiar el look del día. Inténtalo de nuevo.
                  </Text>
                ) : null}
                {outfits.isSuccess && outfits.data.length === 0 ? (
                  <Text variant="body-md" className="text-on-surface-variant">
                    Aún no tienes looks. Prepara la maleta automática o crea uno en Looks.
                  </Text>
                ) : null}
                {days.map((day) => (
                  <TripDayRow
                    key={day.date}
                    label={day.label}
                    forecast={day.forecast}
                    outfits={outfits.data ?? []}
                    selected={day.outfit}
                    warning={day.warning}
                    onSelectOutfit={(outfitId) =>
                      setDayOutfit.mutate({
                        date: day.date,
                        outfitId,
                        garmentIds:
                          outfits.data
                            ?.find((outfit) => outfit.id === outfitId)
                            ?.items.map((item) => item.garmentId) ?? [],
                      })
                    }
                  />
                ))}
              </View>

              <View className="-mx-sm flex-row flex-wrap">
                <Button
                  label="Editar destino y fechas"
                  variant="ghost"
                  onPress={() => router.push({ pathname: '/trip-form', params: { id } })}
                />
                <Button
                  label="Eliminar viaje"
                  variant="ghost-danger"
                  onPress={() => setConfirming(true)}
                />
              </View>
            </>
          )}
        </View>
      </ScrollView>
      <ConfirmDialog
        visible={confirming}
        title="¿Eliminar este viaje?"
        message="Se borran su maleta y la planificación de cada día. Tus prendas no se tocan."
        confirmLabel="Eliminar"
        destructive
        isBusy={remove.isPending}
        error={remove.isError ? 'No se pudo eliminar. Inténtalo de nuevo.' : null}
        onCancel={() => setConfirming(false)}
        onConfirm={() => remove.mutate(id, { onSuccess: back })}
      />
    </FullScreenFlowTemplate>
  );
}
