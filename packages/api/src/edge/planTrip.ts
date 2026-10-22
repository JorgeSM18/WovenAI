import { z } from 'zod';

import type { WovenClient } from '../client';
import { edgeError } from './edgeError';

const FN = 'plan-trip';

export const tripPlanResponseSchema = z.object({
  /** `unavailable`: AI down/unconfigured; `not_enough_garments`: < 2 garments. */
  status: z.enum(['ok', 'unavailable', 'not_enough_garments']),
  days: z.array(
    z.object({
      date: z.string(),
      garmentIds: z.array(z.string()),
      note: z.string().nullable(),
    }),
  ),
});

export type TripPlanResponse = z.infer<typeof tripPlanResponseSchema>;

/** Asks the `plan-trip` Edge Function (Gemini) for one look per trip day from
 *  the user's wardrobe. Only metadata is sent, never photos (ADR-016). The raw
 *  proposal must still be sanitised (core `sanitizeTripPlan`) before use. */
export async function planTrip(client: WovenClient, tripId: string): Promise<TripPlanResponse> {
  const { data, error } = await client.functions.invoke(FN, { body: { trip_id: tripId } });
  if (error) throw await edgeError(FN, error);
  return tripPlanResponseSchema.parse(data);
}
