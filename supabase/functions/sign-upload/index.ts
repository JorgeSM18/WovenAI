// T-0205 · Edge Function: mint a signed upload URL for the caller's own folder.
// Input: { type, mime }. Output: { bucket, path, token, signedUrl }.
// The path is always scoped to the authenticated user's id, so storage RLS and
// this function agree on ownership. Runs on Supabase Edge (Deno).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

import { HttpError, serveJson, takeQuota } from '../_shared/http.ts';

const BUCKET = 'images';

const bodySchema = z.object({
  type: z.enum(['original', 'processed', 'avatar', 'outfit_cover']),
  mime: z.enum(['image/jpeg', 'image/webp', 'image/png']),
});

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/png': 'png',
};

serveJson(bodySchema, async (body, caller) => {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) throw new HttpError(500, 'server_misconfigured');

  await takeQuota(caller, 'upload');
  // A signed URL skips the storage policy, so its limits are checked here.
  const { data: allowed } = await caller.client.rpc('can_upload');
  if (!allowed) throw new HttpError(429, 'upload_limit');

  const path = `${caller.userId}/${body.type}/${crypto.randomUUID()}.${EXT[body.mime]}`;
  // service_role mints the signed URL; the path is already scoped to the user.
  const admin = createClient(url, serviceKey);
  const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error) throw new HttpError(500, 'sign_failed');
  return { bucket: BUCKET, path, token: data.token, signedUrl: data.signedUrl };
});
