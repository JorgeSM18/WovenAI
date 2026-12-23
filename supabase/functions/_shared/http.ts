// Lo común a las Edge Functions de Woven: CORS, validación de la entrada con Zod y
// un cliente que actúa como el usuario que llama (su JWT, con RLS).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  // supabase-js also sends apikey + x-client-info; browsers reject the call otherwise.
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** An expected failure: becomes `{ error: code }` with that status. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

export type Caller = { client: SupabaseClient; userId: string };

/** Counts one use of `fn` and rejects it over the user's hourly limit (AI-003). */
export async function takeQuota(
  { client }: Caller,
  fn: 'process' | 'analyze' | 'search' | 'weather' | 'upload',
): Promise<void> {
  const { data, error } = await client.rpc('take_ai_quota', { p_fn: fn });
  if (error) throw new HttpError(500, 'quota_failed');
  if (!data) throw new HttpError(429, 'rate_limited');
}

/** Serves POST requests of signed-in users whose body matches `schema`. */
export function serveJson<S extends z.ZodTypeAny>(
  schema: S,
  handler: (body: z.infer<S>, caller: Caller) => Promise<unknown>,
): void {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
    if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
    try {
      const authorization = req.headers.get('Authorization');
      if (!authorization) throw new HttpError(401, 'missing_authorization');
      const url = Deno.env.get('SUPABASE_URL');
      const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
      if (!url || !anonKey) throw new HttpError(500, 'server_misconfigured');

      const client = createClient(url, anonKey, {
        global: { headers: { Authorization: authorization } },
      });
      const { data, error } = await client.auth.getUser(authorization.replace(/^Bearer\s+/i, ''));
      if (error || !data.user) throw new HttpError(401, 'unauthorized');

      const body = schema.safeParse(await req.json().catch(() => null));
      if (!body.success) throw new HttpError(400, 'invalid_body');
      return json(await handler(body.data, { client, userId: data.user.id }));
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.code }, err.status);
      console.error('unexpected', err);
      return json({ error: 'internal' }, 500);
    }
  });
}
