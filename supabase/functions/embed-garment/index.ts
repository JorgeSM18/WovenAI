// T-0904 · Edge Function: index a garment for semantic and visual search. Embeds its
// cutout with our own vision service (FashionSigLIP, 768d) and stores it in
// garment.embedding. Text queries share the same space (see search-garments).
import { z } from 'npm:zod@3';

import { HttpError, serveJson } from '../_shared/http.ts';
import {
  analysisSchema,
  callVision,
  downloadImage,
  takeQuota,
  toVector,
} from '../_shared/vision.ts';

serveJson(z.object({ garment_id: z.string().uuid() }), async (body, caller) => {
  const { client } = caller;
  const { data: garment } = await client
    .from('garment')
    .select('original_image_id, processed_image_id')
    .eq('id', body.garment_id)
    .maybeSingle();
  if (!garment) throw new HttpError(404, 'garment_not_found');
  const imageId = garment.processed_image_id ?? garment.original_image_id;
  const { data: asset } = await client
    .from('image_asset')
    .select('storage_path')
    .eq('id', imageId)
    .maybeSingle();
  if (!asset) throw new HttpError(404, 'image_not_found');

  await takeQuota(caller, 'analyze');
  const image = await downloadImage(caller, asset.storage_path);
  const { embedding } = await callVision('/analyze', image, analysisSchema);
  const { error } = await client
    .from('garment')
    .update({ embedding: toVector(embedding) })
    .eq('id', body.garment_id);
  if (error) throw new HttpError(500, 'store_failed');
  return { garment_id: body.garment_id };
});
