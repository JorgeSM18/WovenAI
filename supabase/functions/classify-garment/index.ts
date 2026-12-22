// T-0903 · Edge Function: suggest a garment's attributes from its image with our own
// vision service (FashionSigLIP, zero-shot; no external AI). A photo that still has its
// background gets no color: the background would count as the garment.
import { z } from 'npm:zod@3';

import { HttpError, serveJson } from '../_shared/http.ts';
import { analysisSchema, callVision, downloadImage, takeQuota } from '../_shared/vision.ts';

// Under this probability the attribute is left for the user to fill in.
const MIN_CONFIDENCE: Record<string, number> = {
  category: 0.4,
  pattern: 0.4,
  material: 0.35,
  season: 0.4,
  style: 0.4,
};

serveJson(z.object({ image_asset_id: z.string().uuid() }), async (body, caller) => {
  const { data: asset } = await caller.client
    .from('image_asset')
    .select('storage_path, type')
    .eq('id', body.image_asset_id)
    .maybeSingle();
  if (!asset) throw new HttpError(404, 'image_not_found');

  await takeQuota(caller, 'analyze');
  const image = await downloadImage(caller, asset.storage_path);
  const seen = await callVision('/analyze', image, analysisSchema);
  const sure = (attribute: 'category' | 'pattern' | 'material' | 'season' | 'style') =>
    (seen.confidence[attribute] ?? 0) >= MIN_CONFIDENCE[attribute] ? seen[attribute] : null;
  return {
    item: sure('category') && seen.item,
    categoryName: sure('category'),
    colorName: asset.type === 'processed' ? seen.color : null,
    pattern: sure('pattern'),
    material: sure('material'),
    season: sure('season'),
    style: sure('style'),
  };
});
