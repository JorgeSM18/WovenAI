import { formatTripRange, TRIP_STATUS_LABELS } from '@woven/core';
import { useAuth, useTrips } from '@woven/data';
import { Button, EmptyStateTemplate, Skeleton, Text, TripCard } from '@woven/ui';
import { useNavigate } from 'react-router';
import { ScrollView, View } from 'react-native';

/** Web Viajes: planned trips, newest first, and the entry to plan a new one. */
export function TripsPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const trips = useTrips(session?.user.id ?? '');
  const items = trips.data ?? [];
  const planTrip = () => {
    void navigate('/trips/new');
  };

  if (trips.isError) {
    return (
      <EmptyStateTemplate
        title="No pudimos cargar tus viajes"
        description="Revisa tu conexión e inténtalo de nuevo."
      />
    );
  }

  if (trips.isSuccess && items.length === 0) {
    return (
      <EmptyStateTemplate
        title="Aún no tienes viajes"
        description="Planifica tu primer viaje y prepara el equipaje según el clima del destino."
        action={<Button label="Planificar viaje" onPress={planTrip} />}
      />
    );
  }

  const currentYear = new Date().getFullYear();

  return (
    <ScrollView className="flex-1">
      <View className="gap-md p-md">
        <View className="flex-row items-end justify-between gap-md">
          <View className="flex-1 gap-base">
            <Text variant="headline-lg-mobile" className="text-on-surface">
              Tus viajes
            </Text>
            {trips.isSuccess ? (
              <Text variant="body-md" className="text-on-surface-variant">
                {items.length} {items.length === 1 ? 'viaje planificado' : 'viajes planificados'}
              </Text>
            ) : null}
          </View>
          <Button label="Planificar viaje" onPress={planTrip} />
        </View>

        {trips.isPending
          ? [0, 1].map((key) => <Skeleton key={key} className="h-24 w-full rounded-lg" />)
          : items.map((trip) => (
              <TripCard
                key={trip.id}
                destination={trip.destination}
                status={TRIP_STATUS_LABELS[trip.status]}
                dates={formatTripRange(trip.startDate, trip.endDate, currentYear)}
                onPress={() => {
                  void navigate(`/trip/${trip.id}`);
                }}
              />
            ))}
      </View>
    </ScrollView>
  );
}
