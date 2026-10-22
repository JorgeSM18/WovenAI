import { planTrip } from '@woven/api';
import { sanitizeTripPlan, type TripDraft, type TripPlan } from '@woven/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { saveOutfit } from '../outfit/outfitRepository';
import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import {
  addTripGarment,
  assignOutfitToDay,
  createTrip,
  getTrip,
  getTripDays,
  listTripGarments,
  listTrips,
  removeTripGarment,
} from './tripRepository';
import { applyTripPlan } from './tripPlan';

/** The user's trips. */
export function useTrips(userId: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.trips(userId),
    queryFn: () => listTrips(client),
    enabled: userId.length > 0,
  });
}

/** Creates a trip and refreshes the trip list. */
export function useCreateTrip(userId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: TripDraft) => createTrip(client, userId, draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.trips(userId) }),
  });
}

export function useTrip(id: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.trip(id),
    queryFn: () => getTrip(client, id),
    enabled: id.length > 0,
  });
}

export function useTripGarments(tripId: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.tripGarments(tripId),
    queryFn: () => listTripGarments(client, tripId),
    enabled: tripId.length > 0,
  });
}

/** Adds or removes a garment from the trip's packing list. */
export function useToggleTripGarment(tripId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ garmentId, packed }: { garmentId: string; packed: boolean }) =>
      packed
        ? removeTripGarment(client, tripId, garmentId)
        : addTripGarment(client, tripId, garmentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.tripGarments(tripId) }),
  });
}

export function useTripDays(tripId: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.tripDays(tripId),
    queryFn: () => getTripDays(client, tripId),
    enabled: tripId.length > 0,
  });
}

export function useAssignOutfitToDay(tripId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { date: string; outfitId: string }) =>
      assignOutfitToDay(client, { tripId, date: input.date, outfitId: input.outfitId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.tripDays(tripId) }),
  });
}

export type TripPlanResult =
  { status: 'ok'; plan: TripPlan } | { status: 'unavailable' | 'not_enough_garments' | 'empty' };

/** "Preparar maleta con IA": asks for one look per day and sanitises it against
 *  the trip's dates and the user's garments. Nothing is saved here. */
export function usePlanTrip(tripId: string) {
  const client = useSupabaseClient();
  return useMutation({
    mutationFn: async (allowed: {
      dates: string[];
      garmentIds: string[];
    }): Promise<TripPlanResult> => {
      const response = await planTrip(client, tripId);
      if (response.status !== 'ok') return { status: response.status };
      const plan = sanitizeTripPlan(response, allowed);
      return plan.days.length > 0 ? { status: 'ok', plan } : { status: 'empty' };
    },
  });
}

/** Applies an accepted plan (looks per day + suitcase) and refreshes the trip. */
export function useApplyTripPlan(userId: string, tripId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ plan, destination }: { plan: TripPlan; destination: string }) => {
      const packed = await listTripGarments(client, tripId);
      await applyTripPlan(plan, destination, new Set(packed.map((item) => item.garmentId)), {
        saveOutfit: (input) => saveOutfit(client, input),
        assignDay: (date, outfitId) => assignOutfitToDay(client, { tripId, date, outfitId }),
        packGarment: (garmentId) => addTripGarment(client, tripId, garmentId),
      });
    },
    onSettled: () => {
      // Also on failure: a partial plan may have been applied.
      void queryClient.invalidateQueries({ queryKey: queryKeys.tripDays(tripId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.tripGarments(tripId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.outfits(userId) });
    },
  });
}
