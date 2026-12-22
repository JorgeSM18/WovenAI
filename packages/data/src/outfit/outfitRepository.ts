import type { Json, WovenClient } from '@woven/api';

import {
  firstUrl,
  GARMENT_IMAGES,
  garmentImageKeys,
  signUrls,
  type GarmentImages,
} from '../garment/thumbnails';

export type OutfitItemInput = {
  garmentId: string;
  zIndex: number;
  posX?: number;
  posY?: number;
  rotation?: number;
  scale?: number;
};

export type OutfitInput = {
  name: string;
  matchScore: number | null;
  items: OutfitItemInput[];
};

export type OutfitItemView = {
  garmentId: string;
  name: string;
  /** The garment was deleted from the wardrobe; the look keeps showing it. */
  isArchived: boolean;
  thumbnailUrl: string | null;
  posX: number;
  posY: number;
  zIndex: number;
  rotation: number;
  scale: number;
};

export type Outfit = {
  id: string;
  name: string;
  matchScore: number | null;
  /** Lowest layer first. */
  items: OutfitItemView[];
};

const COLUMNS =
  'id, name, match_score, outfit_item(garment_id, pos_x, pos_y, z_index, rotation, scale, ' +
  `garment(name, deleted_at, ${GARMENT_IMAGES}))`;

type OutfitRow = {
  id: string;
  name: string | null;
  match_score: number | null;
  outfit_item: {
    garment_id: string;
    pos_x: number;
    pos_y: number;
    z_index: number;
    rotation: number;
    scale: number;
    garment: { name: string; deleted_at: string | null } & GarmentImages;
  }[];
};

async function toOutfits(client: WovenClient, rows: OutfitRow[]): Promise<Outfit[]> {
  const urls = await signUrls(
    client,
    rows.flatMap((row) => row.outfit_item.flatMap((i) => garmentImageKeys(i.garment, 'thumb'))),
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name ?? 'Look sin nombre',
    matchScore: row.match_score,
    items: row.outfit_item
      .map((item) => ({
        garmentId: item.garment_id,
        name: item.garment.name,
        isArchived: item.garment.deleted_at !== null,
        thumbnailUrl: firstUrl(garmentImageKeys(item.garment, 'thumb'), urls),
        posX: Number(item.pos_x),
        posY: Number(item.pos_y),
        zIndex: item.z_index,
        rotation: Number(item.rotation),
        scale: Number(item.scale),
      }))
      .sort((a, b) => a.zIndex - b.zIndex),
  }));
}

const PAGE = 200;

/** All the user's outfits with their composition, most recent first (read in keyset
 *  pages until the end). RLS scopes to the caller. */
export async function listOutfits(client: WovenClient): Promise<Outfit[]> {
  type Row = OutfitRow & { created_at: string };
  const rows: Row[] = [];
  for (;;) {
    let query = client
      .from('outfit')
      .select(`created_at, ${COLUMNS}`)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(PAGE);
    const last = rows.at(-1);
    if (last) {
      query = query.or(
        `created_at.lt."${last.created_at}",and(created_at.eq."${last.created_at}",id.lt.${last.id})`,
      );
    }
    const { data, error } = await query.overrideTypes<Row[], { merge: false }>();
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  return toOutfits(client, rows);
}

/** One outfit with its composition. RLS scopes access to the owner. */
export async function getOutfit(client: WovenClient, id: string): Promise<Outfit> {
  const { data, error } = await client
    .from('outfit')
    .select(COLUMNS)
    .eq('id', id)
    .single()
    .overrideTypes<OutfitRow, { merge: false }>();
  if (error) throw error;
  const [outfit] = await toOutfits(client, [data]);
  if (!outfit) throw new Error('outfit not found');
  return outfit;
}

export const toItemsJson = (items: OutfitItemInput[]): Json =>
  items.map((item) => ({
    garment_id: item.garmentId,
    pos_x: item.posX ?? 0,
    pos_y: item.posY ?? 0,
    z_index: item.zIndex,
    rotation: item.rotation ?? 0,
    scale: item.scale ?? 1,
  }));

/** Saves a new outfit and its items in one transaction (`save_outfit` validates that
 *  every garment belongs to the caller). Returns its id. */
export async function saveOutfit(client: WovenClient, input: OutfitInput): Promise<string> {
  const { data: id, error } = await client.rpc('save_outfit', {
    name: input.name,
    items: toItemsJson(input.items),
    p_match_score: input.matchScore ?? undefined,
  });
  if (error) throw error;
  return id;
}

/** Replaces an outfit's name, score and items in one transaction. */
export async function updateOutfit(
  client: WovenClient,
  id: string,
  input: OutfitInput,
): Promise<void> {
  const { error } = await client.rpc('update_outfit', {
    p_outfit: id,
    p_name: input.name,
    p_match_score: input.matchScore ?? undefined,
    p_items: toItemsJson(input.items),
  });
  if (error) throw error;
}

/** Deletes an outfit. The trip days that used it stay, without a look. */
export async function deleteOutfit(client: WovenClient, id: string): Promise<void> {
  const { error } = await client.from('outfit').delete().eq('id', id);
  if (error) throw error;
}
