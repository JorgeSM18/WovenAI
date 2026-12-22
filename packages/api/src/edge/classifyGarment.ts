import { z } from 'zod';

import type { WovenClient } from '../client';
import { edgeError } from './edgeError';

const FN = 'classify-garment';

export const classificationSchema = z.object({
  /** Concrete kind of garment ("shirt"), to propose a name. */
  item: z.string().nullable(),
  categoryName: z.string().nullable(),
  colorName: z.string().nullable(),
  pattern: z.string().nullable(),
  material: z.string().nullable(),
  season: z.string().nullable(),
  style: z.string().nullable(),
});

export type ClassificationResult = z.infer<typeof classificationSchema>;

/** Suggests garment attributes from its image via the `classify-garment` Edge
 *  Function (our own vision service). Attributes it isn't sure about are null; a
 *  photo with its background gets no color. */
export async function classifyGarment(
  client: WovenClient,
  imageAssetId: string,
): Promise<ClassificationResult> {
  const { data, error } = await client.functions.invoke(FN, {
    body: { image_asset_id: imageAssetId },
  });
  if (error) throw await edgeError(FN, error);
  return classificationSchema.parse(data);
}
