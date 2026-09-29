import { removeBackground } from '@woven/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import {
  deleteGarment,
  linkProcessedImage,
  markGarmentWorn,
  setGarmentFavorite,
  type GarmentDetail,
  type WardrobeItem,
} from './garmentRepository';

/** Toggles favorite with optimistic updates to the detail and list caches. */
export function useSetFavorite(userId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) =>
      setGarmentFavorite(client, id, isFavorite),
    onMutate: async ({ id, isFavorite }) => {
      const detailKey = queryKeys.garment(id);
      const listKey = queryKeys.garments(userId);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: detailKey }),
        queryClient.cancelQueries({ queryKey: listKey }),
      ]);
      const prevDetail = queryClient.getQueryData<GarmentDetail>(detailKey);
      const prevList = queryClient.getQueryData<WardrobeItem[]>(listKey);
      if (prevDetail) queryClient.setQueryData(detailKey, { ...prevDetail, isFavorite });
      if (prevList) {
        queryClient.setQueryData(
          listKey,
          prevList.map((item) => (item.id === id ? { ...item, isFavorite } : item)),
        );
      }
      return { prevDetail, prevList };
    },
    onError: (_error, { id }, context) => {
      if (context?.prevDetail) queryClient.setQueryData(queryKeys.garment(id), context.prevDetail);
      if (context?.prevList) queryClient.setQueryData(queryKeys.garments(userId), context.prevList);
    },
    onSettled: (_data, _error, { id }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.garment(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.garments(userId) });
    },
  });
}

/** Marks a garment as worn now and refreshes the affected lists. */
export function useMarkGarmentWorn(userId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markGarmentWorn(client, id),
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.garment(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.forgottenGarments(userId) });
    },
  });
}

/** Soft-deletes a garment and refreshes the wardrobe list + count. */
export function useDeleteGarment(userId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteGarment(client, id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.garment(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.garments(userId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.garmentCount(userId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.forgottenGarments(userId) });
    },
  });
}

/** Removes a saved garment's photo background (self-hosted rembg via Edge) and
 *  links the cutout, then refreshes the lists so the cutout replaces the photo.
 *  Fire-and-forget from the caller's view: a failure leaves the original photo. */
export function useRemoveGarmentBackground(userId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ garmentId, imageId }: { garmentId: string; imageId: string }) => {
      const processedId = await removeBackground(client, imageId);
      await linkProcessedImage(client, garmentId, processedId);
    },
    onSuccess: (_data, { garmentId }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.garment(garmentId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.garments(userId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.forgottenGarments(userId) });
    },
  });
}
