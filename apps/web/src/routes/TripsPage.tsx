import { formatTripRange, TRIP_STATUS_LABELS } from '@woven/core';
import { useTrips } from '@woven/data';
import {
  Button,
  EmptyStateTemplate,
  ErrorState,
  ListSkeleton,
  ScreenHeader,
  TripCard,
} from '@woven/ui';
import { useNavigate } from 'react-router';
import { ScrollView, View } from 'react-native';

import { PAGE } from '../features/layout';
import { useUserId } from '../features/useUserId';

/** Web Viajes: planned trips, next first, and the entry to plan a new one. */
export function TripsPage() {
  const navigate = useNavigate();
  const trips = useTrips(useUserId());
  const items = trips.data ?? [];
  const planTrip = () => {
    void navigate('/trips/new');
  };

  if (trips.isError) {
    return <ErrorState title="No pudimos cargar tus viajes" onRetry={() => void trips.refetch()} />;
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
      <View className={`gap-md ${PAGE}`}>
        <ScreenHeader
          title="Tus viajes"
          subtitle={
            trips.isSuccess
              ? `${items.length} ${items.length === 1 ? 'viaje planificado' : 'viajes planificados'}`
              : null
          }
          action={<Button label="Planificar viaje" onPress={planTrip} />}
        />

        {trips.isPending ? (
          <ListSkeleton variant="rows" />
        ) : (
          <View>
            {items.map((trip) => (
              <TripCard
                key={trip.id}
                destination={trip.destination}
                status={TRIP_STATUS_LABELS[trip.status]}
                dates={formatTripRange(trip.startDate, trip.endDate, currentYear)}
                isPast={trip.status === 'past'}
                onPress={() => {
                  void navigate(`/trip/${trip.id}`);
                }}
              />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
