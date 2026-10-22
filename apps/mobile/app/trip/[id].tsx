import { enumerateDates, formatForecast, formatTripDay, formatTripRange } from '@woven/core';
import {
  useAssignOutfitToDay,
  useGarments,
  useOutfits,
  useTrip,
  useTripDays,
  useTripGarments,
  useTripWeather,
  useToggleTripGarment,
  useTripPlanner,
} from '@woven/data';
import {
  FlowHeader,
  FullScreenFlowTemplate,
  Text,
  TripDayRow,
  TripPackingSection,
  TripPlanSection,
} from '@woven/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { useAuth } from '../../src/providers/AuthProvider';

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tripId = id ?? '';
  const { session } = useAuth();
  const userId = session?.user.id ?? '';

  const trip = useTrip(tripId);
  const wardrobe = useGarments(userId);
  const packed = useTripGarments(tripId);
  const togglePacked = useToggleTripGarment(tripId);
  const outfits = useOutfits(userId);
  const days = useTripDays(tripId);
  const assign = useAssignOutfitToDay(tripId);
  const weather = useTripWeather(tripId);
  const planner = useTripPlanner(userId, tripId);

  const packedIds = new Set(packed.data?.map((item) => item.garmentId));
  const outfitByDate = new Map(days.data?.map((day) => [day.date, day.outfitId]));
  const weatherByDate = new Map(weather.data?.map((snapshot) => [snapshot.date, snapshot]));
  const dates = trip.data ? enumerateDates(trip.data.startDate, trip.data.endDate) : [];

  return (
    <FullScreenFlowTemplate
      header={<FlowHeader title={trip.data?.destination ?? 'Viaje'} onBack={() => router.back()} />}
    >
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="gap-lg p-md">
          {trip.data ? (
            <Text variant="body-md" className="text-on-surface-variant">
              {formatTripRange(trip.data.startDate, trip.data.endDate, new Date().getFullYear())}
            </Text>
          ) : null}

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
            onToggle={(garmentId, isPacked) => togglePacked.mutate({ garmentId, packed: isPacked })}
          />

          <View className="gap-md">
            <Text variant="label-caps" className="text-on-surface-variant">
              Días
            </Text>
            {dates.map((date) => (
              <TripDayRow
                key={date}
                label={formatTripDay(date)}
                forecast={formatForecast(weatherByDate.get(date))}
                outfits={outfits.data ?? []}
                selectedOutfitId={outfitByDate.get(date) ?? null}
                onSelectOutfit={(outfitId) => assign.mutate({ date, outfitId })}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
