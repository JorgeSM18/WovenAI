// Edge Function: permanently delete the caller's account and all their data.
// The client cannot do this (needs service_role). Deleting the auth user
// cascades to public.profile and, from there, to every user-owned table
// (garment, outfit, trip, collections, prefs, image_asset…) via ON DELETE
// CASCADE. Storage objects aren't covered by DB cascade, so we best-effort
// remove the user's files first. Runs on Supabase Edge (Deno).
import { createClient } from 'npm:@supabase/supabase-js@2';

const BUCKET = 'images';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  // supabase-js also sends apikey + x-client-info; browsers reject the call otherwise.
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const PAGE = 1000;

/** Removes every object under `<userId>/<type>/…` in the images bucket; throws
 *  if Storage fails. `list` is paginated (100 by default), so each folder is
 *  emptied page by page — always from the start, since each pass deletes what it
 *  listed. */
async function purgeStorage(admin: ReturnType<typeof createClient>, userId: string): Promise<void> {
  const bucket = admin.storage.from(BUCKET);
  const { data: folders, error } = await bucket.list(userId, { limit: PAGE });
  if (error) throw error;
  for (const folder of folders ?? []) {
    const prefix = `${userId}/${folder.name}`;
    // ponytail: capped at 200 pages (200k files per folder) so a Storage that
    // "deletes" without deleting can't spin forever.
    for (let pass = 0; pass < 200; pass++) {
      const { data: files, error: listError } = await bucket.list(prefix, { limit: PAGE });
      if (listError) throw listError;
      if (!files || files.length === 0) break;
      const { error: removeError } = await bucket.remove(
        files.map((file) => `${prefix}/${file.name}`),
      );
      if (removeError) throw removeError;
    }
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'missing_authorization' }, 401);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return json({ error: 'server_misconfigured' }, 500);

  const token = authHeader.replace(/^Bearer\s+/i, '');
  // Identify the caller from their JWT — a user can only delete their own account.
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return json({ error: 'unauthorized' }, 401);
  const userId = userData.user.id;

  const admin = createClient(url, serviceKey);

  // Photos first: once the account is gone nothing could find (or delete) its
  // files. If the purge fails, keep the account so the user can retry.
  try {
    await purgeStorage(admin, userId);
  } catch (err) {
    console.error('delete-account purge', err);
    return json({ error: 'purge_failed' }, 500);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) return json({ error: 'delete_failed' }, 500);

  return json({ ok: true }, 200);
});
