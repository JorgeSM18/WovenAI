// Cliente del servicio de visión propio (services/rembg, ADR-016). Las fotos solo
// salen hacia ese servicio, nunca hacia un proveedor de IA externo.
import { z } from 'npm:zod@3';

import { HttpError, type Caller } from './http.ts';

const BUCKET = 'images';
// Under the Edge wall-clock limit (150 s); leaves room for photos queued ahead.
const TIMEOUT_MS = 120_000;

/** `images/<key>` (stored) → `<key>` (Storage API key). */
export const stripBucket = (path: string): string =>
  path.startsWith(`${BUCKET}/`) ? path.slice(BUCKET.length + 1) : path;

export const embeddingSchema = z.array(z.number()).length(768);

export const analysisSchema = z.object({
  item: z.string(),
  category: z.string(),
  color: z.string().nullable(),
  pattern: z.string(),
  material: z.string(),
  season: z.string(),
  style: z.string(),
  confidence: z.record(z.number()),
  embedding: embeddingSchema,
});

/** pgvector literal of an embedding. */
export const toVector = (embedding: number[]): string => `[${embedding.join(',')}]`;

/** Counts one use of the AI and rejects it over the hourly limit (AI-003). */
export async function takeQuota({ client }: Caller, fn: 'process' | 'analyze' | 'search') {
  const { data, error } = await client.rpc('take_ai_quota', { p_fn: fn });
  if (error) throw new HttpError(500, 'quota_failed');
  if (!data) throw new HttpError(429, 'rate_limited');
}

/** Downloads an image of the caller (RLS + Storage policies apply). */
export async function downloadImage({ client }: Caller, storagePath: string): Promise<Blob> {
  const { data, error } = await client.storage.from(BUCKET).download(stripBucket(storagePath));
  if (error || !data) throw new HttpError(502, 'download_failed');
  return data;
}

/** Calls the vision service with a photo (multipart) or JSON, and validates its answer. */
export async function callVision<S extends z.ZodTypeAny>(
  path: '/process' | '/analyze' | '/embed',
  input: Blob | Record<string, unknown>,
  schema: S,
): Promise<z.infer<S>> {
  const base = Deno.env.get('VISION_URL');
  if (!base) throw new HttpError(500, 'vision_not_configured');
  const headers: Record<string, string> = {};
  const token = Deno.env.get('VISION_TOKEN');
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit;
  if (input instanceof Blob) {
    const form = new FormData();
    form.append('file', input, 'photo');
    body = form;
  } else {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(input);
  }

  const started = Date.now();
  let res: Response;
  try {
    res = await fetch(base.replace(/\/+$/, '') + path, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    console.error('vision unreachable', path, err);
    throw new HttpError(502, 'vision_unreachable');
  }
  // The model found no garment, or can't read the photo: not a service failure.
  if (res.status === 422) throw new HttpError(422, 'empty_cutout');
  if (res.status === 415 || res.status === 413) throw new HttpError(422, 'bad_image');
  if (!res.ok) {
    console.error('vision', path, res.status, (await res.text()).slice(0, 300));
    throw new HttpError(502, 'vision_failed');
  }
  const parsed = schema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) {
    console.error('vision bad output', path, parsed.error.issues.slice(0, 3));
    throw new HttpError(502, 'vision_bad_output');
  }
  console.log('vision', path, `${Date.now() - started}ms`);
  return parsed.data;
}
