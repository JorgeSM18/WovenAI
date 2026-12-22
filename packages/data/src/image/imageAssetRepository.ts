import type { Database, WovenClient } from '@woven/api';

import { stripBucket } from '../garment/thumbnails';

type ImageAssetInsert = Database['public']['Tables']['image_asset']['Insert'];
export type ImageType = Database['public']['Enums']['image_type'];

export type NewImageAsset = {
  userId: string;
  storagePath: string;
  type: ImageType;
  width: number;
  height: number;
  mime: string;
  bytes: number;
};

/** Records an uploaded image's metadata. Returns the new image_asset id. */
export async function createImageAsset(client: WovenClient, input: NewImageAsset): Promise<string> {
  const row: ImageAssetInsert = {
    user_id: input.userId,
    storage_path: input.storagePath,
    type: input.type,
    width: input.width,
    height: input.height,
    mime: input.mime,
    bytes: input.bytes,
  };
  const { data, error } = await client.from('image_asset').insert(row).select('id').single();
  if (error) throw error;
  return data.id;
}

/** Deletes image assets nothing uses (the photo and cutout of an abandoned
 *  draft): their Storage files first, then their rows. Never call it for images
 *  of a saved garment — the garment would lose them (FK `on delete set null`). */
export async function deleteImageAssets(client: WovenClient, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { data, error } = await client
    .from('image_asset')
    .select('storage_path, thumb_path')
    .in('id', ids);
  if (error) throw error;
  if (data.length > 0) {
    const keys = data
      .flatMap((row) => [row.storage_path, row.thumb_path])
      .filter((path): path is string => path !== null)
      .map(stripBucket);
    const { error: removeError } = await client.storage.from('images').remove(keys);
    if (removeError) throw removeError;
  }
  const { error: deleteError } = await client.from('image_asset').delete().in('id', ids);
  if (deleteError) throw deleteError;
}

/** Deletes the caller's images that no garment, avatar or cover uses (`orphan_images`). */
export async function deleteOrphanImages(client: WovenClient): Promise<void> {
  const { data, error } = await client.rpc('orphan_images');
  if (error) throw error;
  await deleteImageAssets(client, data);
}
