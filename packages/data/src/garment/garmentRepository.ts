import type { Database, WovenClient } from '@woven/api';
import { toPattern, type GarmentTraits, type Pattern, type Season } from '@woven/core';

import { deleteImageAssets } from '../image/imageAssetRepository';
import {
  firstUrl,
  GARMENT_IMAGES,
  garmentImageKeys,
  signUrls,
  type GarmentImages,
} from './thumbnails';

export type WardrobeItem = GarmentTraits & {
  colorHex: string;
  thumbnailUrl: string | null;
};

const LIST_COLUMNS =
  'id, name, is_favorite, season, pattern, style, last_worn_at, created_at, ' +
  'category(name), color(name, hex), garment_fabric(fabric(id, name)), ' +
  GARMENT_IMAGES;

type ListRow = GarmentImages & {
  id: string;
  name: string;
  is_favorite: boolean;
  season: Season | null;
  pattern: string | null;
  style: string[];
  last_worn_at: string | null;
  created_at: string;
  category: { name: string };
  color: { name: string; hex: string };
  garment_fabric: { fabric: { id: string; name: string } }[];
};

function toItem(row: ListRow, thumbnailUrl: string | null): WardrobeItem {
  return {
    id: row.id,
    name: row.name,
    isFavorite: row.is_favorite,
    season: row.season,
    pattern: toPattern(row.pattern),
    styles: row.style,
    materials: row.garment_fabric.map(({ fabric }) => fabric.name),
    categoryName: row.category.name,
    colorName: row.color.name,
    colorHex: row.color.hex,
    idleSince: row.last_worn_at ?? row.created_at,
    thumbnailUrl,
  };
}

const PAGE = 500;

/** The whole wardrobe, newest first, with signed thumbnails. Reads keyset pages
 *  until the end, so search, Studio, suitcase and counters see every garment.
 *  ponytail: metadata of the full wardrobe in memory (~0.5 KB each); move search
 *  to the server if wardrobes pass a few thousand garments. */
export async function listGarments(client: WovenClient): Promise<WardrobeItem[]> {
  const rows: ListRow[] = [];
  for (;;) {
    let query = client
      .from('garment')
      .select(LIST_COLUMNS)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(PAGE);
    const last = rows.at(-1);
    if (last) {
      query = query.or(
        `created_at.lt."${last.created_at}",and(created_at.eq."${last.created_at}",id.lt.${last.id})`,
      );
    }
    const { data, error } = await query.overrideTypes<ListRow[], { merge: false }>();
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  const keys = rows.map((row) => garmentImageKeys(row, 'thumb'));
  const urls = await signUrls(client, keys.flat());
  return rows.map((row, i) => toItem(row, firstUrl(keys[i] ?? [], urls)));
}

export type GarmentDetail = WardrobeItem & {
  categoryId: string;
  colorId: string;
  fabricIds: string[];
  status: Database['public']['Enums']['garment_status'];
  imageUrl: string | null;
  /** ISO timestamp of the last "worn today", or null if never marked. */
  lastWornAt: string | null;
  originalImageId: string | null;
  processedImageId: string | null;
  /** The user prefers the photo over the cutout. */
  showOriginal: boolean;
};

/** Full garment view for the detail and edit screens. RLS scopes it to the owner. */
export async function getGarment(client: WovenClient, id: string): Promise<GarmentDetail> {
  const { data: row, error } = await client
    .from('garment')
    .select(
      `${LIST_COLUMNS}, status, category_id, primary_color_id, original_image_id, processed_image_id`,
    )
    .eq('id', id)
    .single()
    .overrideTypes<
      ListRow & {
        status: GarmentDetail['status'];
        category_id: string;
        primary_color_id: string;
        original_image_id: string | null;
        processed_image_id: string | null;
      },
      { merge: false }
    >();
  if (error) throw error;
  const thumb = garmentImageKeys(row, 'thumb');
  const full = garmentImageKeys(row, 'full');
  const urls = await signUrls(client, [...thumb, ...full]);
  return {
    ...toItem(row, firstUrl(thumb, urls)),
    categoryId: row.category_id,
    colorId: row.primary_color_id,
    fabricIds: row.garment_fabric.map(({ fabric }) => fabric.id),
    status: row.status,
    imageUrl: firstUrl(full, urls),
    lastWornAt: row.last_worn_at,
    originalImageId: row.original_image_id,
    processedImageId: row.processed_image_id,
    showOriginal: row.show_original,
  };
}

/** The attributes the user edits, at creation or later. */
export type GarmentFields = {
  name: string;
  categoryId: string;
  primaryColorId: string;
  season: Season | null;
  pattern: Pattern | null;
  styles: string[];
  fabricIds: string[];
};

const fieldsToRow = (fields: GarmentFields) => ({
  name: fields.name,
  category_id: fields.categoryId,
  primary_color_id: fields.primaryColorId,
  season: fields.season,
  pattern: fields.pattern,
  style: fields.styles,
});

async function setFabrics(client: WovenClient, garmentId: string, fabrics: string[]) {
  const { error } = await client.rpc('set_garment_fabrics', { g: garmentId, fabrics });
  if (error) throw error;
}

export type CreateGarmentInput = GarmentFields & {
  userId: string;
  originalImageId: string | null;
  /** Background-removed image, when it was already produced. */
  processedImageId?: string | null;
};

/** Creates a garment. Returns its id. */
export async function createGarment(
  client: WovenClient,
  input: CreateGarmentInput,
): Promise<string> {
  const { data, error } = await client
    .from('garment')
    .insert({
      ...fieldsToRow(input),
      user_id: input.userId,
      original_image_id: input.originalImageId,
      processed_image_id: input.processedImageId ?? null,
      status: 'active',
    })
    .select('id')
    .single();
  if (error) throw error;
  // The garment is saved at this point; losing the materials must not make the
  // user save it twice.
  if (input.fabricIds.length > 0) {
    await setFabrics(client, data.id, input.fabricIds).catch((err: unknown) => {
      console.error('[garment] materials not saved', err);
    });
  }
  return data.id;
}

export async function updateGarment(
  client: WovenClient,
  id: string,
  fields: GarmentFields,
): Promise<void> {
  const { error } = await client.from('garment').update(fieldsToRow(fields)).eq('id', id);
  if (error) throw error;
  await setFabrics(client, id, fields.fabricIds);
}

/** Toggles the favorite flag. */
export async function setGarmentFavorite(
  client: WovenClient,
  id: string,
  isFavorite: boolean,
): Promise<void> {
  const { error } = await client.from('garment').update({ is_favorite: isFavorite }).eq('id', id);
  if (error) throw error;
}

/** Chooses between the original photo and the cutout; neither is modified. */
export async function setShowOriginal(
  client: WovenClient,
  id: string,
  showOriginal: boolean,
): Promise<void> {
  const { error } = await client
    .from('garment')
    .update({ show_original: showOriginal })
    .eq('id', id);
  if (error) throw error;
}

/** Records that the garment was worn now (drives Forgotten Pieces). */
export async function markGarmentWorn(client: WovenClient, id: string): Promise<void> {
  const { error } = await client
    .from('garment')
    .update({ last_worn_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

/** Deletes a garment. If a look or trip uses it, it is archived instead (they keep
 *  showing it); otherwise its images are removed from Storage too. */
export async function deleteGarment(client: WovenClient, id: string): Promise<void> {
  const { data: imageIds, error } = await client.rpc('delete_garment', { g: id });
  if (error) throw error;
  await cleanUpImages(client, imageIds);
}

/** Best effort: the garment no longer points at these images, so failing to
 *  remove their files must not fail the user's action. */
async function cleanUpImages(client: WovenClient, ids: (string | null)[]): Promise<void> {
  const unused = ids.filter((id): id is string => id !== null);
  await deleteImageAssets(client, unused).catch((err: unknown) => {
    console.error('[garment] unused images not removed', err);
  });
}

type CurrentImages = Pick<GarmentDetail, 'id' | 'originalImageId' | 'processedImageId'>;

/** Swaps the garment's photo; the cutout is produced again in the background. */
export async function replaceGarmentPhoto(
  client: WovenClient,
  garment: CurrentImages,
  newImageId: string,
): Promise<void> {
  const { error } = await client
    .from('garment')
    .update({
      original_image_id: newImageId,
      processed_image_id: null,
      show_original: false,
      embedding: null,
    })
    .eq('id', garment.id);
  if (error) throw error;
  await cleanUpImages(client, [garment.originalImageId, garment.processedImageId]);
}

export type PendingImageWork = {
  garmentId: string;
  /** Photo to cut out, or null when only the search embedding is missing. */
  imageId: string | null;
  /** Cutout from an older version of the pipeline, removed once replaced. */
  staleImageId: string | null;
};

const PENDING_BATCH = 20; // one batch per run; the next run picks up the rest

/** Garments whose photo still needs work: no cutout, a cutout from before the
 *  catalogue presentation (those have no thumbnail), or no search embedding. The
 *  database is the queue, so pending work survives an app restart or a reload. */
export async function listPendingImageWork(client: WovenClient): Promise<PendingImageWork[]> {
  const base = () =>
    client
      .from('garment')
      .select(
        'id, original_image_id, processed_image_id, processed:image_asset!garment_processed_image_id_fkey(thumb_path)',
      )
      .is('deleted_at', null)
      .not('original_image_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(PENDING_BATCH);
  const [uncut, unindexed, stale] = await Promise.all([
    base().is('processed_image_id', null),
    base().is('embedding', null).not('processed_image_id', 'is', null),
    client
      .from('garment')
      .select(
        'id, original_image_id, processed_image_id, processed:image_asset!garment_processed_image_id_fkey!inner(thumb_path)',
      )
      .is('deleted_at', null)
      .not('original_image_id', 'is', null)
      .is('processed.thumb_path', null)
      .limit(PENDING_BATCH),
  ]);
  const error = uncut.error ?? unindexed.error ?? stale.error;
  if (error) throw error;
  const work = new Map<string, PendingImageWork>();
  for (const row of [...(uncut.data ?? []), ...(stale.data ?? []), ...(unindexed.data ?? [])]) {
    if (work.has(row.id)) continue;
    const isCurrent = row.processed !== null && row.processed.thumb_path !== null;
    work.set(row.id, {
      garmentId: row.id,
      imageId: isCurrent ? null : row.original_image_id,
      staleImageId: isCurrent ? null : row.processed_image_id,
    });
  }
  return [...work.values()];
}

/** Links a finished cutout to its garment — only if the photo is still the one it
 *  was made from (the user may have replaced it meanwhile). */
export async function linkCutout(
  client: WovenClient,
  work: { garmentId: string; imageId: string; staleImageId: string | null },
  processedImageId: string,
): Promise<void> {
  const { data, error } = await client
    .from('garment')
    .update({ processed_image_id: processedImageId })
    .eq('id', work.garmentId)
    .eq('original_image_id', work.imageId)
    .select('id');
  if (error) throw error;
  if (data.length === 0) await cleanUpImages(client, [processedImageId]);
  else if (work.staleImageId !== processedImageId) await cleanUpImages(client, [work.staleImageId]);
}

export type GarmentMatchRow = { id: string; similarity: number };

/** Garments that look like this one, by image embedding. */
export async function listSimilarGarments(
  client: WovenClient,
  id: string,
): Promise<GarmentMatchRow[]> {
  const { data, error } = await client.rpc('similar_garments', { g: id, match_count: 50 });
  if (error) throw error;
  return data;
}
