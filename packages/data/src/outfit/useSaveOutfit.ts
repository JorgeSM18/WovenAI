import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import {
  deleteOutfit,
  getOutfit,
  listOutfits,
  saveOutfit,
  updateOutfit,
  type OutfitInput,
} from './outfitRepository';

/** Creates the outfit, or replaces it when `id` is given; resolves its id. */
export function useSaveOutfit() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string | null; input: OutfitInput }) => {
      if (!id) return saveOutfit(client, input);
      await updateOutfit(client, id, input);
      return id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.allOutfits() }),
  });
}

export function useDeleteOutfit() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteOutfit(client, id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.outfit(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allOutfits() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allTrips() });
    },
  });
}

/** The user's saved outfits. */
export function useOutfits(userId: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.outfits(userId),
    queryFn: () => listOutfits(client),
    enabled: userId.length > 0,
  });
}

/** A single outfit's composition (items with positions + thumbnails). */
export function useOutfit(id: string) {
  const client = useSupabaseClient();
  return useQuery({
    queryKey: queryKeys.outfit(id),
    queryFn: () => getOutfit(client, id),
    enabled: id.length > 0,
  });
}
