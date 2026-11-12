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
  Text,
  TripCard,
} from '@woven/ui';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { View } from 'react-native';

import { ProfileHeaderButton } from '../../src/components/ProfileHeaderButton';
import { useAuth } from '../../src/providers/AuthProvider';

export default function TripsScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const trips = useTrips(userId);
  const items = trips.data ?? [];
  const isEmpty = trips.isSuccess && items.length === 0;

  return (
    <View className="flex-1 bg-background">
      <AppHeader trailing={<ProfileHeaderButton />} />

      <View className="gap-base px-md pt-md">
        <Text variant="headline-lg-mobile" className="text-on-surface">
          Tus viajes
        </Text>
        {trips.isSuccess ? (
          <Text variant="body-md" className="text-on-surface-variant">
            {items.length} {items.length === 1 ? 'viaje planificado' : 'viajes planificados'}
          </Text>
        ) : null}
      </View>

      {trips.isPending ? (
        <ListSkeleton variant="rows" />
      ) : trips.isError ? (
        <ErrorState title="No pudimos cargar tus viajes" onRetry={() => void trips.refetch()} />
      ) : isEmpty ? (
        <EmptyStateTemplate
          title="Aún no tienes viajes"
          description="Planifica tu primer viaje y prepara el equipaje según el clima del destino."
          action={<Button label="Planificar viaje" onPress={() => router.push('/trip-new')} />}
        />
      ) : (
        <FlashList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16 }}
          refreshing={trips.isRefetching}
          onRefresh={() => void trips.refetch()}
          renderItem={({ item }) => (
            <View className="mb-sm">
              <TripCard
                destination={item.destination}
                status={TRIP_STATUS_LABELS[item.status]}
                dates={formatTripRange(item.startDate, item.endDate, new Date().getFullYear())}
                onPress={() => router.push(`/trip/${item.id}`)}
              />
            </View>
          )}
        />
      )}

      <View className="absolute bottom-lg right-md">
        <Fab
          icon={<Icon name="plus" size={24} className="text-on-primary" />}
          accessibilityLabel="Planificar viaje"
          onPress={() => router.push('/trip-new')}
        />
      </View>
    </View>
  );
}
