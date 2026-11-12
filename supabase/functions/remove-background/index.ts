// T-0902 · Edge Function: remove a garment photo's background via a self-hosted
// rembg service (REMBG_URL), then store the transparent PNG as a `processed`
// image_asset. The original bytes only ever reach YOUR own service — never an
// external AI provider (ADR-016 privacy rule). Runs on Supabase Edge (Deno).
//
// Every Storage/DB access runs as the caller (their JWT), so RLS and the storage
// policies enforce ownership — no service_role (which has no table grants).
//
// Idempotent: the cutout of an original always lives at
// `<user>/processed/<original image_asset id>.png`, so a retry returns the same
// asset instead of producing duplicates, and the original is never overwritten.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { decode } from 'npm:fast-png@6';
import { z } from 'npm:zod@3';

const BUCKET = 'images';
const DEFAULT_MODEL = 'isnet-general-use'; // Apache-2.0; see services/rembg/README.md
// A cutout whose subject covers less than this share of the photo is the model
// finding nothing; the garment keeps its original photo instead of a blank image.
const MIN_SUBJECT_SHARE = 0.005;
// Under the Edge wall-clock limit (150 s); leaves room for a cold rembg start.
const REMBG_TIMEOUT_MS = 100_000;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  // supabase-js also sends apikey + x-client-info; browsers reject the call otherwise.
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const bodySchema = z.object({ image_asset_id: z.string().uuid() });

function json(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** `images/<key>` (stored) → `<key>` (Storage API key). */
function stripBucket(storagePath: string): string {
  return storagePath.startsWith(`${BUCKET}/`) ? storagePath.slice(BUCKET.length + 1) : storagePath;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'missing_authorization' }, 401);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const rembgUrl = Deno.env.get('REMBG_URL');
  if (!url || !anonKey) return json({ error: 'server_misconfigured' }, 500);
  if (!rembgUrl) return json({ error: 'rembg_not_configured' }, 500);

  const token = authHeader.replace(/^Bearer\s+/i, '');
  // Acts as the caller for everything below.
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return json({ error: 'unauthorized' }, 401);
  const userId = userData.user.id;

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return json({ error: 'invalid_body' }, 400);
  }

  // Ownership: RLS returns the asset only if the caller owns it.
  const { data: asset, error: assetError } = await userClient
    .from('image_asset')
    .select('id, storage_path, type, mime')
    .eq('id', body.image_asset_id)
    .single();
  if (assetError || !asset) return json({ error: 'image_not_found' }, 404);
  // Already a cutout — nothing to do.
  if (asset.type === 'processed') return json({ processed_image_id: asset.id }, 200);

  // Cache: this original was already processed (retry, another device…).
  const path = `${userId}/processed/${asset.id}.png`;
  const storagePath = `${BUCKET}/${path}`;
  const findExisting = () =>
    userClient.from('image_asset').select('id').eq('storage_path', storagePath).maybeSingle();
  const { data: existing } = await findExisting();
  if (existing) return json({ processed_image_id: existing.id }, 200);

  // Download the original. storage_path is client-written, but the storage
  // policy only lets the caller read their own folder (and 0015 pins the path).
  const { data: original, error: downloadError } = await userClient.storage
    .from(BUCKET)
    .download(stripBucket(asset.storage_path));
  if (downloadError || !original) return json({ error: 'download_failed' }, 502);

  // Send to the self-hosted rembg service (stock `rembg s` exposes /api/remove
  // accepting a multipart `file` and returning image/png). A failure never
  // blocks the user — the caller falls back to the original image.
  let png: Uint8Array;
  try {
    const form = new FormData();
    form.append(
      'file',
      new Blob([await original.arrayBuffer()], { type: asset.mime ?? undefined }),
    );
    // Always name the model: rembg's own default is `bria-rmbg` (RMBG-2.0),
    // whose licence is non-commercial (ADR-016). It must be baked into the
    // rembg image (services/rembg/Dockerfile).
    form.append('model', Deno.env.get('REMBG_MODEL') ?? DEFAULT_MODEL);
    // Optional bearer token for a private deployment (e.g. a private HF Space).
    const rembgToken = Deno.env.get('REMBG_TOKEN');
    const res = await fetch(rembgUrl, {
      method: 'POST',
      body: form,
      headers: rembgToken ? { Authorization: `Bearer ${rembgToken}` } : undefined,
      signal: AbortSignal.timeout(REMBG_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error('remove-background rembg', res.status, (await res.text()).slice(0, 500));
      return json({ error: 'rembg_failed' }, 502);
    }
    png = new Uint8Array(await res.arrayBuffer());
  } catch (err) {
    console.error('remove-background unreachable', err);
    return json({ error: 'rembg_unreachable' }, 502);
  }
  // Validate the model's output before it can replace the photo: it must be an
  // RGBA PNG (not, say, the HTML page of a service that is still waking up)…
  let cutout: { width: number; height: number; data: ArrayLike<number>; channels: number };
  try {
    cutout = decode(png);
    if (cutout.channels !== 4) throw new Error(`${cutout.channels} channels`);
  } catch (err) {
    console.error('remove-background rembg returned a bad image', err);
    return json({ error: 'rembg_bad_output' }, 502);
  }
  // …and actually contain the garment.
  const pixels = cutout.width * cutout.height;
  let opaque = 0;
  for (let alpha = 3; alpha < cutout.data.length; alpha += 4) {
    if (cutout.data[alpha] > 127) opaque++;
  }
  if (opaque < pixels * MIN_SUBJECT_SHARE) return json({ error: 'empty_cutout' }, 422);

  // Store the transparent PNG next to (never over) the original. `upsert` lets a
  // retry reuse the file left by an attempt that failed before recording it.
  const { error: uploadError } = await userClient.storage
    .from(BUCKET)
    .upload(path, png, { contentType: 'image/png', upsert: true });
  if (uploadError) return json({ error: 'upload_failed' }, 502);

  const { data: inserted, error: insertError } = await userClient
    .from('image_asset')
    .insert({
      user_id: userId,
      storage_path: storagePath,
      type: 'processed',
      width: cutout.width,
      height: cutout.height,
      mime: 'image/png',
      bytes: png.byteLength,
    })
    .select('id')
    .single();
  if (insertError || !inserted) {
    // Unique storage_path (migration 0016): a concurrent request recorded the
    // same cutout first — return that one.
    const { data: winner } = await findExisting();
    if (winner) return json({ processed_image_id: winner.id }, 200);
    // No row points at the file: remove it rather than leave an orphan.
    console.error('remove-background record', insertError);
    await userClient.storage.from(BUCKET).remove([path]);
    return json({ error: 'record_failed' }, 500);
  }

  return json({ processed_image_id: inserted.id }, 200);
});
