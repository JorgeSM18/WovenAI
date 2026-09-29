/** Short Spanish label for an AI match score (0-100). */
export function matchLabel(score: number): string {
  if (score >= 85) return 'Combinación excelente';
  if (score >= 70) return 'Muy buena combinación';
  if (score >= 50) return 'Combinación correcta';
  return 'Combinación arriesgada';
}

// Grid on the phone-width canvas the looks are drawn on (items are 110×150).
const LAYOUT = { columns: 3, originX: 20, originY: 20, stepX: 125, stepY: 165 };

/** Canvas items for a look built by picking garments: a tidy 3-column grid in
 *  pick order, so saved looks render cleanly in the outfit canvas. */
export function autoLayoutOutfit(garmentIds: string[]) {
  return garmentIds.map((garmentId, index) => ({
    garmentId,
    posX: LAYOUT.originX + (index % LAYOUT.columns) * LAYOUT.stepX,
    posY: LAYOUT.originY + Math.floor(index / LAYOUT.columns) * LAYOUT.stepY,
    zIndex: index,
    rotation: 0,
    scale: 1,
  }));
}
