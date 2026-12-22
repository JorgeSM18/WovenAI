import { formatForecast, greeting } from '@woven/core';
import { useForgottenGarments, useGarmentCount, useProfile, useTodayLook } from '@woven/data';
import { usePhotoQueue } from '@woven/store';
import { ErrorState, GarmentRowSection, InsightBanner, StatCard, TodayLookCard } from '@woven/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { useUserId } from '../features/useUserId';

// Side-by-side hero + stat from this width (same breakpoint as the top nav).
const WIDE_MIN_WIDTH = 768;

/** Web Home: today's look, photos to review, wardrobe count and forgotten pieces. */
export function HomePage() {
  const userId = useUserId();
  const navigate = useNavigate();
  const profile = useProfile(userId);
  const forgotten = useForgottenGarments(userId);
  const garmentCount = useGarmentCount(userId);
  const pending = usePhotoQueue((state) => state.items).filter((p) => p.userId === userId).length;
  const [skip, setSkip] = useState(0);
  const today = useTodayLook(userId, skip);
  const wide = useWindowDimensions().width >= WIDE_MIN_WIDTH;

  if (garmentCount.isError) {
    return (
      <ErrorState
        title="No pudimos cargar tu armario"
        onRetry={() => void garmentCount.refetch()}
      />
    );
  }

  const weather = today.look?.weather ?? null;
  const forecast = weather
    ? formatForecast({ temp_c: weather.tempC, condition: weather.condition }, profile.data?.units)
    : null;

  return (
    <ScrollView className="flex-1">
      <View className="gap-md p-md">
        {pending > 0 ? (
          <InsightBanner
            icon="image-multiple-outline"
            text={`Tienes ${pending} ${pending === 1 ? 'foto' : 'fotos'} por añadir.`}
            actionLabel="Continuar"
            onAction={() => void navigate('/garment/new')}
          />
        ) : null}
        <View className={wide ? 'flex-row items-start gap-md' : 'gap-md'}>
          <TodayLookCard
            className={wide ? 'flex-[2]' : undefined}
            greeting={greeting(new Date().getHours())}
            weather={forecast ? [weather?.location, forecast].filter(Boolean).join(' · ') : null}
            garments={today.look?.garments ?? null}
            isLoading={today.isLoading}
            isSaving={today.isSaving}
            error={today.saveError}
            onOpenGarment={(id) => void navigate(`/garment/${id}`)}
            onSave={() => today.save((id) => void navigate(`/outfit/${id}`))}
            onNext={() => setSkip(skip + 1)}
            onAddGarments={() => void navigate('/garment/new')}
            onSetCity={
              profile.isSuccess && !profile.data.homeCity
                ? () => void navigate('/profile')
                : undefined
            }
          />
          <View className={wide ? 'flex-1' : undefined}>
            <StatCard
              label="Prendas en tu armario"
              value={garmentCount.isSuccess ? String(garmentCount.data) : '—'}
            />
          </View>
        </View>

        {garmentCount.data ? (
          <GarmentRowSection
            title="Piezas olvidadas"
            description="Prendas que no usas desde hace más de 60 días."
            emptyText="Ninguna: usas bien tu armario."
            items={forgotten.data ?? []}
            onOpen={(id) => void navigate(`/garment/${id}`)}
            cardWidth={wide ? 180 : 140}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}
