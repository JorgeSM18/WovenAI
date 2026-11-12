import { enumerateDates, formatForecast, formatTripDay, formatTripRange } from '@woven/core';
import {
  useAssignOutfitToDay,
  useAuth,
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
  Skeleton,
  Text,
  TripDayRow,
  TripPackingSection,
  TripPlanSection,
} from '@woven/ui';
import { useNavigate, useParams } from 'react-router';
import { ScrollView, View } from 'react-native';

/** Web trip detail (/trip/:id): luggage and a look per day with its forecast. */
export function TripPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const userId = session?.user.id ?? '';

  const trip = useTrip(id);
  const wardrobe = useGarments(userId);
  const packed = useTripGarments(id);
  const togglePacked = useToggleTripGarment(id);
  const outfits = useOutfits(userId);
  const days = useTripDays(id);
  const assign = useAssignOutfitToDay(id);
  const weather = useTripWeather(id);
  const planner = useTripPlanner(userId, id);

  const packedIds = new Set(packed.data?.map((item) => item.garmentId));
  const outfitByDate = new Map(days.data?.map((day) => [day.date, day.outfitId]));
  const weatherByDate = new Map(weather.data?.map((snapshot) => [snapshot.date, snapshot]));
  const dates = trip.data ? enumerateDates(trip.data.startDate, trip.data.endDate) : [];

  return (
    <View className="flex-1">
      <FlowHeader
        title={trip.data?.destination ?? 'Viaje'}
        onBack={() => {
          void navigate('/trips');
        }}
      />
      <ScrollView className="flex-1">
        <View className="gap-lg p-md">
          {trip.isPending ? (
            <Skeleton className="h-24 w-full rounded-lg" />
          ) : trip.isError ? (
            <Text variant="body-md" className="text-error">
              No pudimos cargar este viaje.
            </Text>
          ) : (
            <>
              <Text variant="body-md" className="text-on-surface-variant">
                {formatTripRange(trip.data.startDate, trip.data.endDate, new Date().getFullYear())}
              </Text>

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
                onToggle={(garmentId, isPacked) =>
                  togglePacked.mutate({ garmentId, packed: isPacked })
                }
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
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
