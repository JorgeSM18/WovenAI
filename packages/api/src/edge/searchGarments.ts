import { z } from 'zod';

import type { WovenClient } from '../client';
import { edgeError } from './edgeError';

const FN = 'search-garments';

export const garmentMatchSchema = z.object({
  id: z.string().uuid(),
  similarity: z.number(),
});

const searchResultSchema = z.object({ results: z.array(garmentMatchSchema) });

export type GarmentMatch = z.infer<typeof garmentMatchSchema>;

/** Semantic wardrobe search via the `search-garments` Edge Function: ranks the
 *  caller's garments by how well their image matches the text. */
export async function searchGarments(
  client: WovenClient,
  query: string,
  matchCount?: number,
): Promise<GarmentMatch[]> {
  const { data, error } = await client.functions.invoke(FN, {
    body: { query, match_count: matchCount },
  });
  if (error) throw await edgeError(FN, error);
  return searchResultSchema.parse(data).results;
}
