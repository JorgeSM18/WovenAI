import {
  enumerateDates,
  formatForecast,
  formatTripDay,
  missingForWeather,
  packingInsight,
  planTripOutfits,
  type DayWeather,
  type TripPlan,
} from '@woven/core';
import type { WeatherSnapshot } from '@woven/api';
import { useState } from 'react';

import { useTripWeather } from '../ai/useAi';
import { useGarments } from '../garment/useGarments';
import { useOutfits } from '../outfit/useSaveOutfit';
import { useProfile } from '../profile/useProfile';
import { useStylePreferences } from '../stylePreference/useStylePreferences';
import { useApplyTripPlan, useTrip, useTripDays, useTripGarments } from './useTrips';

type PlanGarment = { id: string; name: string; thumbnailUrl: string | null };

/** What the "Maleta automática" section shows (matches @woven/ui TripPlanSection). */
export type TripPlanView =
  | { status: 'idle' | 'empty' | 'applied' }
  | {
      status: 'ready';
      days: {
        date: string;
        label: string;
        forecast: string | null;
        note: string | null;
        garments: PlanGarment[];
      }[];
      packingCount: number;
      /** Trip days no look could be made for. */
      uncovered: number;
    };

const toDayWeather = (snapshot: WeatherSnapshot | undefined): DayWeather | null =>
  snapshot ? { tempC: snapshot.temp_c, condition: snapshot.condition } : null;

/** The trip's days with their forecast, their look and whether it covers the weather,
 *  plus what the suitcase still lacks. */
export function useTripOverview(userId: string, tripId: string) {
  const trip = useTrip(tripId);
  const wardrobe = useGarments(userId);
  const weather = useTripWeather(tripId);
  const outfits = useOutfits(userId);
  const packed = useTripGarments(tripId);
  const assigned = useTripDays(tripId);
  const units = useProfile(userId).data?.units;

  const byId = new Map((wardrobe.data ?? []).map((g) => [g.id, g]));
  const outfitById = new Map((outfits.data ?? []).map((o) => [o.id, o]));
  const weatherByDate = new Map((weather.data ?? []).map((w) => [w.date, w]));
  const outfitByDate = new Map((assigned.data ?? []).map((d) => [d.date, d.outfitId]));
  // A garment deleted from the wardrobe is no longer in the suitcase.
  const packedIds = new Set(
    (packed.data ?? []).map((g) => g.garmentId).filter((garmentId) => byId.has(garmentId)),
  );

  const days = trip.data
    ? enumerateDates(trip.data.startDate, trip.data.endDate).map((date) => {
        const snapshot = weatherByDate.get(date);
        const outfit = outfitById.get(outfitByDate.get(date) ?? '') ?? null;
        const garments = (outfit?.items ?? []).flatMap((item) => byId.get(item.garmentId) ?? []);
        return {
          date,
          label: formatTripDay(date),
          forecast: formatForecast(snapshot, units),
          weather: toDayWeather(snapshot),
          outfit,
          warning: garments.length > 0 ? missingForWeather(garments, toDayWeather(snapshot)) : null,
        };
      })
    : [];

  return {
    trip,
    days,
    packedIds,
    insight:
      packed.isSuccess && packedIds.size > 0
        ? packingInsight(wardrobe.data ?? [], packedIds, days)
        : null,
  };
}

/** Automatic suitcase: propose a look per day from the wardrobe, show it, apply or
 *  discard it. Computed on the device; nothing is saved until it is applied. */
export function useTripPlanner(userId: string, tripId: string) {
  const { trip, days } = useTripOverview(userId, tripId);
  const wardrobe = useGarments(userId);
  const styles = useStylePreferences(userId);
  const apply = useApplyTripPlan();
  const [plan, setPlan] = useState<TripPlan | null>(null);
  const garmentById = new Map((wardrobe.data ?? []).map((g) => [g.id, g]));

  const generate = () => {
    apply.reset();
    setPlan(
      planTripOutfits(
        wardrobe.data ?? [],
        days,
        (styles.data ?? []).map((s) => s.tag),
      ),
    );
  };

  let view: TripPlanView;
  if (apply.isSuccess) view = { status: 'applied' };
  else if (!plan) view = { status: 'idle' };
  else if (plan.days.length === 0) view = { status: 'empty' };
  else {
    view = {
      status: 'ready',
      packingCount: plan.packing.length,
      uncovered: days.length - plan.days.length,
      days: plan.days.map((day) => ({
        date: day.date,
        label: formatTripDay(day.date),
        forecast: days.find(({ date }) => date === day.date)?.forecast ?? null,
        note: day.note,
        garments: day.garments.flatMap(({ id }) => {
          const garment = garmentById.get(id);
          return garment ? [{ id, name: garment.name, thumbnailUrl: garment.thumbnailUrl }] : [];
        }),
      })),
    };
  }

  return {
    view,
    canGenerate: trip.isSuccess && wardrobe.isSuccess,
    generate,
    applyPlan: () => {
      if (plan && trip.data) apply.mutate({ trip: trip.data, plan });
    },
    isApplying: apply.isPending,
    applyError: apply.isError
      ? 'No se pudo aplicar la maleta y no se ha cambiado nada. Inténtalo de nuevo.'
      : null,
    discard: () => {
      apply.reset();
      setPlan(null);
    },
  };
}
