import { categoryLabel, greeting } from '@woven/core';
import { useForgottenGarments, useGarmentCount } from '@woven/data';
import { AppHeader, ForgottenPiecesSection, StatCard, TodayLookCard } from '@woven/ui';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';

import { ProfileHeaderButton } from '../../src/components/ProfileHeaderButton';
import { useAuth } from '../../src/providers/AuthProvider';

export default function HomeScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const forgotten = useForgottenGarments(userId);
  const garmentCount = useGarmentCount(userId);

  return (
    <View className="flex-1 bg-background">
      <AppHeader trailing={<ProfileHeaderButton />} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={forgotten.isRefetching}
            onRefresh={() => void forgotten.refetch()}
          />
        }
      >
        <View className="gap-md p-md">
          <TodayLookCard greeting={greeting(new Date().getHours())} />

          <StatCard
            label="Prendas en tu armario"
            value={garmentCount.isSuccess ? String(garmentCount.data) : '—'}
          />

          <ForgottenPiecesSection
            items={(forgotten.data ?? []).map((garment) => ({
              id: garment.id,
              name: garment.name,
              category: garment.categoryName && categoryLabel(garment.categoryName),
              imageUri: garment.thumbnailUrl,
              isFavorite: garment.isFavorite,
            }))}
            onOpen={(id) => router.push(`/garment/${id}`)}
          />
        </View>
      </ScrollView>
    </View>
  );
}
