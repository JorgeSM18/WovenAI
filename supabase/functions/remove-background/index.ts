// T-0902 · Edge Function: cut a garment out of its photo and present it like a
// catalogue (straight, centred, same scale) with our own vision service, then store
// the transparent image and its thumbnail as a `processed` image_asset. The photo
// never reaches an external AI provider (ADR-016), and the original is not touched.
//
// Every Storage/DB access runs as the caller (their JWT), so RLS and the storage
// policies enforce ownership — no service_role (which has no table grants).
//
// Idempotent: the result of an original always lives at
// `<user>/processed/<original image_asset id>.<VERSION>.webp`, so a retry returns the
// same asset instead of a duplicate. Bump VERSION when the pipeline's output changes.
import { decodeBase64 } from 'jsr:@std/encoding@1/base64';
import { z } from 'npm:zod@3';

import { HttpError, serveJson } from '../_shared/http.ts';
import { callVision, downloadImage, takeQuota } from '../_shared/vision.ts';

const BUCKET = 'images';
const VERSION = 'v2';
const MIME = 'image/webp';

const processedSchema = z.object({
  image: z.string().min(1),
  thumb: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

serveJson(z.object({ image_asset_id: z.string().uuid() }), async (body, caller) => {
  const { client, userId } = caller;
  // Ownership: RLS returns the asset only if the caller owns it.
  const { data: asset } = await client
    .from('image_asset')
    .select('id, storage_path, type')
    .eq('id', body.image_asset_id)
    .maybeSingle();
  if (!asset) throw new HttpError(404, 'image_not_found');
  // Already a cutout — nothing to do.
  if (asset.type === 'processed') return { processed_image_id: asset.id };

  // Cache: this original was already processed (retry, another device…).
  const path = `${userId}/processed/${asset.id}.${VERSION}.webp`;
  const thumbPath = `${userId}/processed/${asset.id}.${VERSION}.thumb.webp`;
  const storagePath = `${BUCKET}/${path}`;
  const findExisting = () =>
    client.from('image_asset').select('id').eq('storage_path', storagePath).maybeSingle();
  const { data: existing } = await findExisting();
  if (existing) return { processed_image_id: existing.id };

  await takeQuota(caller, 'process');
  const photo = await downloadImage(caller, asset.storage_path);
  const result = await callVision('/process', photo, processedSchema);
  const image = decodeBase64(result.image);

  // `upsert` lets a retry reuse the files of an attempt that failed before recording.
  const bucket = client.storage.from(BUCKET);
  const uploads = await Promise.all([
    bucket.upload(path, image, { contentType: MIME, upsert: true }),
    bucket.upload(thumbPath, decodeBase64(result.thumb), { contentType: MIME, upsert: true }),
  ]);
  if (uploads.some(({ error }) => error)) {
    await bucket.remove([path, thumbPath]);
    throw new HttpError(502, 'upload_failed');
  }

  const { data: inserted, error: insertError } = await client
    .from('image_asset')
    .insert({
      user_id: userId,
      storage_path: storagePath,
      thumb_path: `${BUCKET}/${thumbPath}`,
      type: 'processed',
      width: result.width,
      height: result.height,
      mime: MIME,
      bytes: image.byteLength,
    })
    .select('id')
    .single();
  if (inserted) return { processed_image_id: inserted.id };

  // Unique storage_path (0016): a concurrent request recorded it first — return that.
  const { data: winner } = await findExisting();
  if (winner) return { processed_image_id: winner.id };
  // No row points at the files: remove them rather than leave orphans.
  console.error('remove-background record', insertError);
  await bucket.remove([path, thumbPath]);
  throw new HttpError(500, 'record_failed');
});
