import { z } from 'zod';

import type { WovenClient } from '../client';
import { edgeError } from './edgeError';

const FN = 'embed-garment';

const embedGarmentResultSchema = z.object({ garment_id: z.string().uuid() });

/** Indexes a garment for semantic and visual search via the `embed-garment` Edge
 *  Function (our own vision service, never an external AI — ADR-016). */
export async function embedGarment(client: WovenClient, garmentId: string): Promise<void> {
  const { data, error } = await client.functions.invoke(FN, { body: { garment_id: garmentId } });
  if (error) throw await edgeError(FN, error);
  embedGarmentResultSchema.parse(data);
}
