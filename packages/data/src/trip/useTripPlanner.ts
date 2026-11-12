import { enumerateDates, formatForecast, formatTripDay } from '@woven/core';
import { useState } from 'react';

import { useTripWeather } from '../ai/useAi';
import { useGarments } from '../garment/useGarments';
import { useApplyTripPlan, usePlanTrip, useTrip } from './useTrips';

type PlanGarment = { id: string; name: string; thumbnailUrl: string | null };

/** What the "Maleta con IA" section shows (matches @woven/ui TripPlanSection). */
export type TripPlanView =
  | { status: 'idle' | 'loading' | 'unavailable' | 'not_enough_garments' | 'empty' | 'applied' }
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
    };

/** Trip packing assistant: generate a proposal, show it, apply or discard it.
 *  Shared by mobile and web. */
export function useTripPlanner(userId: string, tripId: string) {
  const trip = useTrip(tripId);
  const wardrobe = useGarments(userId);
  const weather = useTripWeather(tripId);
  const plan = usePlanTrip(tripId);
  const apply = useApplyTripPlan(userId, tripId);
  const [applied, setApplied] = useState(false);

  const garmentById = new Map((wardrobe.data ?? []).map((g) => [g.id, g]));
  const forecastByDate = new Map((weather.data ?? []).map((w) => [w.date, w]));

  const generate = () => {
    if (!trip.data) return;
    setApplied(false);
    plan.mutate({
      dates: enumerateDates(trip.data.startDate, trip.data.endDate),
      garmentIds: (wardrobe.data ?? []).map((g) => g.id),
    });
  };

  const result = plan.data;
  let view: TripPlanView;
  if (applied) view = { status: 'applied' };
  else if (plan.isPending) view = { status: 'loading' };
  else if (plan.isError) view = { status: 'unavailable' };
  else if (!result) view = { status: 'idle' };
  else if (result.status !== 'ok') view = { status: result.status };
  else {
    view = {
      status: 'ready',
      packingCount: result.plan.packing.length,
      days: result.plan.days.map((day) => ({
        date: day.date,
        label: formatTripDay(day.date),
        forecast: formatForecast(forecastByDate.get(day.date)),
        note: day.note,
        garments: day.garmentIds.flatMap((id) => {
          const garment = garmentById.get(id);
          return garment ? [{ id, name: garment.name, thumbnailUrl: garment.thumbnailUrl }] : [];
        }),
      })),
    };
  }

  return {
    view,
    canGenerate: Boolean(trip.data) && wardrobe.isSuccess,
    generate,
    applyPlan: () => {
      if (result?.status !== 'ok' || !trip.data) return;
      apply.mutate(
        { plan: result.plan, destination: trip.data.destination },
        { onSuccess: () => setApplied(true) },
      );
    },
    isApplying: apply.isPending,
    applyError: apply.isError
      ? 'No se pudo aplicar la maleta. Revisa el viaje e inténtalo de nuevo.'
      : null,
    discard: () => {
      plan.reset();
      setApplied(false);
    },
  };
}
