import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import {
  deleteGarment,
  markGarmentWorn,
  setGarmentFavorite,
  setShowOriginal,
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
      void queryClient.invalidateQueries({ queryKey: queryKeys.garments(userId) });
    },
  });
}

/** Switches a garment between its original photo and the cutout, everywhere. */
export function useSetShowOriginal() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, showOriginal }: { id: string; showOriginal: boolean }) =>
      setShowOriginal(client, id, showOriginal),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.allGarments() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allOutfits() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allTrips() });
    },
  });
}

/** Deletes a garment (archived if a look or trip uses it) and refreshes the wardrobe. */
export function useDeleteGarment(userId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteGarment(client, id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.garment(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.garments(userId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.collections(userId) });
    },
  });
}

/** The garment detail's actions (favorite, worn today, photo or cutout, delete) with one
 *  user-facing error for whichever failed — shared by mobile and web. */
export function useGarmentDetailActions(userId: string, garmentId: string) {
  const setFavorite = useSetFavorite(userId);
  const markWorn = useMarkGarmentWorn(userId);
  const remove = useDeleteGarment(userId);
  const original = useSetShowOriginal();

  return {
    toggleFavorite: (isFavorite: boolean) =>
      setFavorite.mutate({ id: garmentId, isFavorite: !isFavorite }),
    markWorn: () => markWorn.mutate(garmentId),
    isMarkingWorn: markWorn.isPending,
    setShowOriginal: (showOriginal: boolean) => original.mutate({ id: garmentId, showOriginal }),
    /** Deletes the garment; `onDeleted` runs once it's gone. */
    deleteGarment: (onDeleted: () => void, onSettled?: () => void) =>
      remove.mutate(garmentId, { onSuccess: onDeleted, onSettled }),
    isDeleting: remove.isPending,
    error: markWorn.isError
      ? 'No se pudo marcar como usada. Inténtalo de nuevo.'
      : remove.isError
        ? 'No se pudo eliminar la prenda. Inténtalo de nuevo.'
        : setFavorite.isError
          ? 'No se pudo actualizar el favorito. Inténtalo de nuevo.'
          : original.isError
            ? 'No se pudo cambiar la imagen. Inténtalo de nuevo.'
            : null,
  };
}
