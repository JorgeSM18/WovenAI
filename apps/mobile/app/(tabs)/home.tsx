import { formatForecast, greeting } from '@woven/core';
import {
  useForgottenGarments,
  useGarmentCount,
  useNeedsOnboarding,
  useProfile,
  useTodayLook,
} from '@woven/data';
import { usePhotoQueue } from '@woven/store';
import {
  AppHeader,
  ErrorState,
  GarmentRowSection,
  InsightBanner,
  StatCard,
  TodayLookCard,
} from '@woven/ui';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { ProfileHeaderButton } from '../../src/components/ProfileHeaderButton';
import { useUserId } from '../../src/providers/useUserId';

export default function HomeScreen() {
  const userId = useUserId();
  const profile = useProfile(userId);
  const forgotten = useForgottenGarments(userId);
  const garmentCount = useGarmentCount(userId);
  const needsOnboarding = useNeedsOnboarding(userId);
  const pending = usePhotoQueue((state) => state.items).filter((p) => p.userId === userId).length;
  const [skip, setSkip] = useState(0);
  const today = useTodayLook(userId, skip);

  // Photos taken without a connection count as started: don't welcome again.
  if (needsOnboarding && pending === 0) return <Redirect href="/onboarding" />;

  const weather = today.look?.weather ?? null;
  const forecast = weather
    ? formatForecast({ temp_c: weather.tempC, condition: weather.condition }, profile.data?.units)
    : null;

  return (
    <View className="flex-1 bg-background">
      <AppHeader trailing={<ProfileHeaderButton />} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={forgotten.isRefetching}
            onRefresh={() => {
              void forgotten.refetch();
              void garmentCount.refetch();
            }}
          />
        }
      >
        <View className="gap-md px-margin-mobile py-gutter">
          {pending > 0 ? (
            <InsightBanner
              icon="image-multiple-outline"
              text={`Tienes ${pending} ${pending === 1 ? 'foto' : 'fotos'} por añadir.`}
              actionLabel="Continuar"
              onAction={() => router.push('/garment-review')}
            />
          ) : null}
          {garmentCount.isError ? (
            <ErrorState
              title="No pudimos cargar tu armario"
              onRetry={() => void garmentCount.refetch()}
            />
          ) : (
            <>
              <TodayLookCard
                greeting={greeting(new Date().getHours())}
                weather={
                  forecast ? [weather?.location, forecast].filter(Boolean).join(' · ') : null
                }
                garments={today.look?.garments ?? null}
                isLoading={today.isLoading}
                isSaving={today.isSaving}
                error={today.saveError}
                onOpenGarment={(id) => router.push(`/garment/${id}`)}
                onSave={() => today.save((id) => router.push(`/outfit/${id}`))}
                onNext={() => setSkip(skip + 1)}
                onAddGarments={() => router.push('/capture')}
                onSetCity={
                  profile.isSuccess && !profile.data.homeCity
                    ? () => router.push('/edit-profile')
                    : undefined
                }
              />
              <StatCard
                label="Prendas en tu armario"
                value={garmentCount.isSuccess ? String(garmentCount.data) : '—'}
              />
              {garmentCount.data ? (
                <GarmentRowSection
                  title="Piezas olvidadas"
                  description="Prendas que no usas desde hace más de 60 días."
                  emptyText="Ninguna: usas bien tu armario."
                  items={forgotten.data ?? []}
                  onOpen={(id) => router.push(`/garment/${id}`)}
                />
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
