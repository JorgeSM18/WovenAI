import { suggestCollections } from '@woven/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useGarments } from '../garment/useGarments';
import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import {
  deleteCollection,
  listCollections,
  saveCollection,
  type CollectionInput,
} from './collectionRepository';

/** The user's collections, proposals from their wardrobe, and the actions on them. */
export function useCollections(userId: string) {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  const wardrobe = useGarments(userId);
  const query = useQuery({
    queryKey: queryKeys.collections(userId),
    queryFn: () => listCollections(client),
    enabled: userId.length > 0,
  });
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.collections(userId) });
  const save = useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: CollectionInput }) =>
      saveCollection(client, id, input),
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteCollection(client, id),
    onSuccess,
  });

  return {
    collections: query.data ?? [],
    suggested: query.data
      ? suggestCollections(
          wardrobe.data ?? [],
          query.data.map(({ name }) => name),
        )
      : [],
    save: (id: string | null, input: CollectionInput, onSaved?: (id: string) => void) =>
      save.mutate({ id, input }, { onSuccess: onSaved }),
    remove: (id: string, onRemoved?: () => void) => remove.mutate(id, { onSuccess: onRemoved }),
    isSaving: save.isPending || remove.isPending,
    error: save.isError
      ? 'No se pudo guardar la colección. Inténtalo de nuevo.'
      : remove.isError
        ? 'No se pudo eliminar la colección. Inténtalo de nuevo.'
        : null,
  };
}
