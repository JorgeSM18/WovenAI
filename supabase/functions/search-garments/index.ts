// T-0904 · Edge Function: semantic wardrobe search ("algo elegante para una boda").
// Embeds the query with our own vision service (FashionSigLIP) and ranks the
// caller's garments by similarity with the `search_garments` RPC (RLS-scoped).
import { z } from 'npm:zod@3';

import { HttpError, serveJson } from '../_shared/http.ts';
import { callVision, embeddingSchema, takeQuota, toVector } from '../_shared/vision.ts';

const bodySchema = z.object({
  query: z.string().trim().min(1).max(200),
  match_count: z.number().int().positive().max(50).default(20),
});

const matchSchema = z.object({ id: z.string(), similarity: z.number() });

serveJson(bodySchema, async (body, caller) => {
  await takeQuota(caller, 'search');
  const { embedding } = await callVision(
    '/embed',
    { text: body.query },
    z.object({ embedding: embeddingSchema }),
  );
  const { data, error } = await caller.client.rpc('search_garments', {
    query_embedding: toVector(embedding),
    match_count: body.match_count,
  });
  if (error) throw new HttpError(500, 'search_failed');
  // Similarities are small and their level depends on the query, so "related" is
  // relative to the best match. ponytail: tuned on 156 photos; revisit with real use.
  const results = z.array(matchSchema).parse(data ?? []);
  const top = results[0]?.similarity ?? 0;
  return { results: results.filter(({ similarity }) => similarity > 0 && similarity >= top / 2) };
});
