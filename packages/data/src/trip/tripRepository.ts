import type { Json, WovenClient } from '@woven/api';
import {
  autoLayoutOutfit,
  formatTripDay,
  type Trip,
  type TripDraft,
  type TripPlan,
} from '@woven/core';

import {
  firstUrl,
  GARMENT_IMAGES,
  garmentImageKeys,
  signUrls,
  type GarmentImages,
} from '../garment/thumbnails';
import { toItemsJson } from '../outfit/outfitRepository';

/** A trip as stored. Its status is derived from the dates (`tripStatus`): the
 *  stored one would go stale as days pass. */
export type StoredTrip = Omit<Trip, 'status'>;

export type TripGarment = {
  garmentId: string;
  name: string;
  thumbnailUrl: string | null;
};

export type TripDayAssignment = {
  date: string;
  outfitId: string | null;
};

const COLUMNS = 'id, destination, start_date, end_date';

const rowToTrip = (row: {
  id: string;
  destination: string;
  start_date: string;
  end_date: string;
}): StoredTrip => ({
  id: row.id,
  destination: row.destination,
  startDate: row.start_date,
  endDate: row.end_date,
});

/** The user's trips, soonest start first. RLS scopes to the caller. */
export async function listTrips(client: WovenClient): Promise<StoredTrip[]> {
  const { data, error } = await client
    .from('trip')
    .select(COLUMNS)
    .order('start_date', { ascending: true });
  if (error) throw error;
  return data.map(rowToTrip);
}

/** Creates a trip. Returns the new trip id. */
export async function createTrip(
  client: WovenClient,
  userId: string,
  draft: TripDraft,
): Promise<string> {
  const { data, error } = await client
    .from('trip')
    .insert({
      user_id: userId,
      destination: draft.destination.trim(),
      start_date: draft.startDate,
      end_date: draft.endDate,
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

/** Changes destination and dates; days left out of the new range are dropped. */
export async function updateTrip(client: WovenClient, id: string, draft: TripDraft): Promise<void> {
  const { error } = await client.rpc('update_trip', {
    p_trip: id,
    p_destination: draft.destination.trim(),
    p_start: draft.startDate,
    p_end: draft.endDate,
  });
  if (error) throw error;
}

/** Deletes a trip with its suitcase, days and weather. Its looks are kept. */
export async function deleteTrip(client: WovenClient, id: string): Promise<void> {
  const { error } = await client.from('trip').delete().eq('id', id);
  if (error) throw error;
}

export async function getTrip(client: WovenClient, id: string): Promise<StoredTrip> {
  const { data, error } = await client.from('trip').select(COLUMNS).eq('id', id).single();
  if (error) throw error;
  return rowToTrip(data);
}

/** Garments packed for a trip, with a signed thumbnail. */
export async function listTripGarments(
  client: WovenClient,
  tripId: string,
): Promise<TripGarment[]> {
  const { data, error } = await client
    .from('trip_garment')
    .select(`garment(id, name, ${GARMENT_IMAGES})`)
    .eq('trip_id', tripId)
    .overrideTypes<{ garment: { id: string; name: string } & GarmentImages }[], { merge: false }>();
  if (error) throw error;
  const urls = await signUrls(
    client,
    data.flatMap(({ garment }) => garmentImageKeys(garment, 'thumb')),
  );
  return data.map(({ garment }) => ({
    garmentId: garment.id,
    name: garment.name,
    thumbnailUrl: firstUrl(garmentImageKeys(garment, 'thumb'), urls),
  }));
}

export async function addTripGarments(
  client: WovenClient,
  tripId: string,
  garmentIds: string[],
): Promise<void> {
  const { error } = await client.from('trip_garment').upsert(
    garmentIds.map((garment_id) => ({ trip_id: tripId, garment_id })),
    { ignoreDuplicates: true },
  );
  if (error) throw error;
}

export async function removeTripGarment(
  client: WovenClient,
  tripId: string,
  garmentId: string,
): Promise<void> {
  const { error } = await client
    .from('trip_garment')
    .delete()
    .eq('trip_id', tripId)
    .eq('garment_id', garmentId);
  if (error) throw error;
}

/** Days of a trip that already have an outfit assigned. */
export async function getTripDays(
  client: WovenClient,
  tripId: string,
): Promise<TripDayAssignment[]> {
  const { data, error } = await client
    .from('trip_day')
    .select('date, outfit_id')
    .eq('trip_id', tripId);
  if (error) throw error;
  return data.map((row) => ({ date: row.date, outfitId: row.outfit_id }));
}

/** Assigns an outfit to a trip day, or leaves the day without one (`null`). */
export async function setTripDayOutfit(
  client: WovenClient,
  { tripId, date, outfitId }: { tripId: string; date: string; outfitId: string | null },
): Promise<void> {
  const { error } = outfitId
    ? await client.rpc('assign_outfit_to_day', { p_trip: tripId, p_date: date, p_outfit: outfitId })
    : await client.from('trip_day').delete().eq('trip_id', tripId).eq('date', date);
  if (error) throw error;
}

/** Applies a packing proposal in one transaction: a look per day, assigned to it,
 *  and its garments in the suitcase. Replaces the looks of an earlier proposal. */
export async function applyTripPlan(
  client: WovenClient,
  trip: StoredTrip,
  plan: TripPlan,
): Promise<void> {
  const days: Json = plan.days.map((day) => ({
    date: day.date,
    name: `${trip.destination} · ${formatTripDay(day.date)}`,
    match_score: day.score,
    items: toItemsJson(autoLayoutOutfit(day.garments)),
  }));
  const { error } = await client.rpc('apply_trip_plan', { p_trip: trip.id, p_days: days });
  if (error) throw error;
}
