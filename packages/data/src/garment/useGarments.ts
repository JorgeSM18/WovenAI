import type { WovenClient } from '@woven/api';
import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import {
  getGarment,
  listGarments,
  listSimilarGarments,
  type WardrobeItem,
} from './garmentRepository';

const wardrobeQuery = (client: WovenClient, userId: string) => ({
  queryKey: queryKeys.garments(userId),
  queryFn: () => listGarments(client),
  enabled: userId.length > 0,
});

/** The user's whole wardrobe (active garments + signed thumbnails). */
export function useGarments(userId: string) {
  const client = useSupabaseClient();
  return useQuery(wardrobeQuery(client, userId));
}

const countOf = (items: WardrobeItem[]) => items.length;

/** Number of active garments: same source as the inventory, so they always agree. */
export function useGarmentCount(userId: string) {
  const client = useSupabaseClient();
  return useQuery({ ...wardrobeQuery(client, userId), select: countOf });
}

const FORGOTTEN_MS = 60 * 24 * 60 * 60 * 1000;
const FORGOTTEN_MAX = 12;

/** Garments not worn in 60+ days — counting from the day they were added if they
 *  were never worn — longest first. */
export function forgottenGarments(items: WardrobeItem[], now = Date.now()): WardrobeItem[] {
  return items
    .filter((item) => now - Date.parse(item.idleSince) > FORGOTTEN_MS)
    .sort((a, b) => Date.parse(a.idleSince) - Date.parse(b.idleSince))
    .slice(0, FORGOTTEN_MAX);
}

const selectForgotten = (items: WardrobeItem[]) => forgottenGarments(items);

/** Forgotten pieces for the Home carousel. */
export function useForgottenGarments(userId: string) {
  const client = useSupabaseClient();
  return useQuery({ ...wardrobeQuery(client, userId), select: selectForgotten });
}

/** A single garment's detail (attributes + signed image URL). */
export function useGarment(id: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.garment(id),
    queryFn: () => getGarment(client, id),
    enabled: id.length > 0,
  });
}

// Enough to see duplicates; more would just be the rest of the category.
const MAX_SIMILAR = 6;

/** Garments of the same category that look like this one (visual search). */
export function useSimilarGarments(userId: string, id: string): WardrobeItem[] {
  const client = useSupabaseClient();
  const wardrobe = useGarments(userId);
  const { data } = useQuery({
    queryKey: queryKeys.similarGarments(id),
    queryFn: () => listSimilarGarments(client, id),
    enabled: id.length > 0,
  });
  const byId = new Map((wardrobe.data ?? []).map((item) => [item.id, item]));
  const category = byId.get(id)?.categoryName;
  return (data ?? [])
    .flatMap((match) => byId.get(match.id) ?? [])
    .filter((item) => item.categoryName === category)
    .slice(0, MAX_SIMILAR);
}
