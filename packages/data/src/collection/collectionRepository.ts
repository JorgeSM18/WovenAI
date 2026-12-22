import type { WovenClient } from '@woven/api';

export type Collection = { id: string; name: string; isSuggested: boolean; garmentIds: string[] };

export async function listCollections(client: WovenClient): Promise<Collection[]> {
  const { data, error } = await client
    .from('collection')
    .select('id, name, is_ai_generated, collection_item(garment_id)')
    .order('name', { ascending: true });
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    isSuggested: row.is_ai_generated,
    garmentIds: row.collection_item.map((item) => item.garment_id),
  }));
}

export type CollectionInput = { name: string; garmentIds: string[]; isSuggested?: boolean };

/** Creates a collection, or renames and refills it when `id` is given, in one
 *  transaction (`save_collection`). */
export async function saveCollection(
  client: WovenClient,
  id: string | null,
  input: CollectionInput,
): Promise<string> {
  const { data, error } = await client.rpc('save_collection', {
    p_id: id ?? undefined,
    p_name: input.name.trim(),
    p_garments: input.garmentIds,
    p_suggested: input.isSuggested ?? false,
  });
  if (error) throw error;
  return data;
}

/** Deletes the collection; its garments stay in the wardrobe. */
export async function deleteCollection(client: WovenClient, id: string): Promise<void> {
  const { error } = await client.from('collection').delete().eq('id', id);
  if (error) throw error;
}
