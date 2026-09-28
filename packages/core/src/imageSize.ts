/** Upload limit for the long edge of any image (§10.2). */
export const MAX_IMAGE_EDGE = 2048;

/** Scales (width, height) down so the long edge is ≤ `max`, keeping the aspect
 *  ratio; images already within the limit are returned unchanged. */
export function fitWithin(
  width: number,
  height: number,
  max: number = MAX_IMAGE_EDGE,
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
