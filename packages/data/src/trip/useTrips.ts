import {
  localIsoDate,
  tripStatus,
  upcomingFirst,
  type Trip,
  type TripDraft,
  type TripPlan,
} from '@woven/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import {
  addTripGarments,
  applyTripPlan,
  createTrip,
  deleteTrip,
  getTrip,
  getTripDays,
  listTripGarments,
  listTrips,
  removeTripGarment,
  setTripDayOutfit,
  updateTrip,
  type StoredTrip,
} from './tripRepository';

const withStatus = (trip: StoredTrip): Trip => ({
  ...trip,
  status: tripStatus(trip.startDate, trip.endDate, localIsoDate()),
});
const allWithStatus = (trips: StoredTrip[]) => upcomingFirst(trips.map(withStatus));

/** The user's trips. */
export function useTrips(userId: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.trips(userId),
    queryFn: () => listTrips(client),
    enabled: userId.length > 0,
    select: allWithStatus,
  });
}

export function useTrip(id: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.trip(id),
    queryFn: () => getTrip(client, id),
    enabled: id.length > 0,
    select: withStatus,
  });
}

/** Creates a trip, or changes it when `id` is given; resolves its id. */
export function useSaveTrip(userId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, draft }: { id: string | null; draft: TripDraft }) => {
      if (!id) return createTrip(client, userId, draft);
      await updateTrip(client, id, draft);
      return id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.allTrips() }),
  });
}

export function useDeleteTrip() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTrip(client, id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.trip(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allTrips() });
    },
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
        : addTripGarments(client, tripId, [garmentId]),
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

/** Sets or clears a day's look. Its garments also go into the suitcase. */
export function useSetTripDayOutfit(tripId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { date: string; outfitId: string | null; garmentIds: string[] }) => {
      await setTripDayOutfit(client, { tripId, date: input.date, outfitId: input.outfitId });
      if (input.garmentIds.length > 0) await addTripGarments(client, tripId, input.garmentIds);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tripDays(tripId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.tripGarments(tripId) });
    },
  });
}

/** Applies an accepted plan (looks per day + suitcase) and refreshes the trip. */
export function useApplyTripPlan() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ trip, plan }: { trip: StoredTrip; plan: TripPlan }) =>
      applyTripPlan(client, trip, plan),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.allTrips() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allOutfits() });
    },
  });
}
