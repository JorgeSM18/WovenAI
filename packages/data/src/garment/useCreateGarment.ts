import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import {
  createGarment,
  replaceGarmentPhoto,
  updateGarment,
  type CreateGarmentInput,
  type GarmentDetail,
  type GarmentFields,
} from './garmentRepository';

/** Creates a garment and refreshes everything about garments, including the
 *  pending image work (its cutout is produced in the background). */
export function useCreateGarment() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateGarmentInput) => createGarment(client, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.allGarments() });
    },
  });
}

/** Saves an edited garment's attributes. */
export function useUpdateGarment() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: GarmentFields }) =>
      updateGarment(client, id, fields),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.allGarments() }),
  });
}

/** Swaps a garment's photo for a newly uploaded one. */
export function useReplacePhoto() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ garment, newImageId }: { garment: GarmentDetail; newImageId: string }) =>
      replaceGarmentPhoto(client, garment, newImageId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.allGarments() });
      // Looks and trips show the garment too.
      void queryClient.invalidateQueries({ queryKey: queryKeys.allOutfits() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allTrips() });
    },
  });
}
