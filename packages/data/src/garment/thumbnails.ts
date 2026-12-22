import type { WovenClient } from '@woven/api';

const BUCKET = 'images';
const SIGNED_URL_TTL = 60 * 60;
const BATCH = 200; // ids per request: keeps URLs and bodies small

/** Removes the `<bucket>/` prefix from a stored storage_path to get the key. */
export function stripBucket(storagePath: string): string {
  return storagePath.startsWith(`${BUCKET}/`) ? storagePath.slice(BUCKET.length + 1) : storagePath;
}

function chunk<T>(items: T[]): T[][] {
  return Array.from({ length: Math.ceil(items.length / BATCH) }, (_, i) =>
    items.slice(i * BATCH, (i + 1) * BATCH),
  );
}

type ImageRef = { storage_path: string; thumb_path: string | null } | null;

/** Embedded select of a garment's two images, for `garmentImageKeys`. */
export const GARMENT_IMAGES =
  'show_original, ' +
  'original:image_asset!garment_original_image_id_fkey(storage_path, thumb_path), ' +
  'processed:image_asset!garment_processed_image_id_fkey(storage_path, thumb_path)';

export type GarmentImages = { show_original: boolean; original: ImageRef; processed: ImageRef };

/** Storage keys to try, best first: the cutout (unless the user prefers the
 *  photo), then the other image in case the file is missing. */
export function garmentImageKeys(garment: GarmentImages, size: 'thumb' | 'full'): string[] {
  const images = garment.show_original
    ? [garment.original, garment.processed]
    : [garment.processed, garment.original];
  return images.flatMap((image) => {
    if (!image) return [];
    const thumb = size === 'thumb' && image.thumb_path ? [image.thumb_path] : [];
    return [...thumb, image.storage_path].map(stripBucket);
  });
}

/** key → signed URL, for the files that exist (private bucket). */
export async function signUrls(client: WovenClient, keys: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const unique = [...new Set(keys)];
  await Promise.all(
    chunk(unique).map(async (batch) => {
      const { data } = await client.storage.from(BUCKET).createSignedUrls(batch, SIGNED_URL_TTL);
      for (const entry of data ?? []) {
        if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
      }
    }),
  );
  return urls;
}

/** First of `keys` that could be signed. */
export const firstUrl = (keys: string[], urls: Map<string, string>): string | null =>
  keys.map((key) => urls.get(key)).find((url) => url !== undefined) ?? null;

/** garmentId → signed thumbnail URL. RLS scopes the reads to the caller. */
export async function signedThumbnailsByGarment(
  client: WovenClient,
  garmentIds: string[],
): Promise<Map<string, string>> {
  const rows = await Promise.all(
    chunk([...new Set(garmentIds)]).map(async (ids) => {
      const { data, error } = await client
        .from('garment')
        .select(`id, ${GARMENT_IMAGES}`)
        .in('id', ids)
        .overrideTypes<({ id: string } & GarmentImages)[], { merge: false }>();
      if (error) throw error;
      return data;
    }),
  );
  const keysByGarment = new Map(rows.flat().map((row) => [row.id, garmentImageKeys(row, 'thumb')]));
  const urls = await signUrls(client, [...keysByGarment.values()].flat());
  const result = new Map<string, string>();
  for (const [id, keys] of keysByGarment) {
    const url = firstUrl(keys, urls);
    if (url) result.set(id, url);
  }
  return result;
}
