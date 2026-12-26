import { formatTripRange, TRIP_STATUS_LABELS } from '@woven/core';
import { useTrips } from '@woven/data';
import {
  AppHeader,
  Button,
  EmptyStateTemplate,
  ErrorState,
  Fab,
  Icon,
  ListSkeleton,
  ScreenHeader,
  TripCard,
} from '@woven/ui';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { View } from 'react-native';

import { ProfileHeaderButton } from '../../src/components/ProfileHeaderButton';
import { useUserId } from '../../src/providers/useUserId';

export default function TripsScreen() {
  const userId = useUserId();
  const trips = useTrips(userId);
  const items = trips.data ?? [];
  const isEmpty = trips.isSuccess && items.length === 0;

  return (
    <View className="flex-1 bg-background">
      <AppHeader trailing={<ProfileHeaderButton />} />

      <View className="px-margin-mobile py-sm">
        <ScreenHeader
          title="Tus viajes"
          subtitle={
            trips.isSuccess
              ? `${items.length} ${items.length === 1 ? 'viaje planificado' : 'viajes planificados'}`
              : null
          }
        />
      </View>

      {trips.isPending ? (
        <View className="px-margin-mobile">
          <ListSkeleton variant="rows" />
        </View>
      ) : trips.isError ? (
        <ErrorState title="No pudimos cargar tus viajes" onRetry={() => void trips.refetch()} />
      ) : isEmpty ? (
        <EmptyStateTemplate
          title="Aún no tienes viajes"
          description="Planifica tu primer viaje y prepara el equipaje según el clima del destino."
          action={<Button label="Planificar viaje" onPress={() => router.push('/trip-form')} />}
        />
      ) : (
        <FlashList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 112 }}
          refreshing={trips.isRefetching}
          onRefresh={() => void trips.refetch()}
          renderItem={({ item }) => (
            <TripCard
              destination={item.destination}
              status={TRIP_STATUS_LABELS[item.status]}
              dates={formatTripRange(item.startDate, item.endDate, new Date().getFullYear())}
              isPast={item.status === 'past'}
              onPress={() => router.push(`/trip/${item.id}`)}
            />
          )}
        />
      )}

      <View className="absolute bottom-lg right-md">
        <Fab
          icon={<Icon name="plus" size={24} className="text-on-primary" />}
          accessibilityLabel="Planificar viaje"
          onPress={() => router.push('/trip-form')}
        />
      </View>
    </View>
  );
}
