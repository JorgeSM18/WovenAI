/** Short Spanish label for a match score (0-100). */
export function matchLabel(score: number): string {
  if (score >= 85) return 'Combinación excelente';
  if (score >= 70) return 'Muy buena combinación';
  if (score >= 50) return 'Combinación correcta';
  return 'Combinación arriesgada';
}

/** Looks are composed on this canvas and scaled to whatever width shows them.
 *  Positions are the top-left corner of the garment's unscaled box; it scales and
 *  rotates around its center. */
export const LOOK_CANVAS = { width: 395, height: 527 } as const;
export const LOOK_ITEM = { width: 110, height: 150 } as const;

export type LookPlacement = { posX: number; posY: number; scale: number };

/** Where each category goes in a flat lay: center on the canvas and size. */
const SLOTS: Record<string, { x: number; y: number; scale: number }> = {
  Bottoms: { x: 140, y: 380, scale: 1.8 },
  Dresses: { x: 140, y: 270, scale: 2.4 },
  Tops: { x: 125, y: 150, scale: 1.75 },
  Outerwear: { x: 285, y: 165, scale: 1.8 },
  Footwear: { x: 315, y: 440, scale: 1.05 },
  Bags: { x: 265, y: 330, scale: 1 },
  Accessories: { x: 350, y: 315, scale: 0.7 },
};
const LAYER_ORDER = Object.keys(SLOTS);
const FREE_SLOT = { x: 200, y: 260, scale: 1.2 };
/** Shift for another garment of the same category, so both can be seen. */
const STEP = 36;

/** Flat-lay spot for a garment, given how many of its category are already there. */
export function placeInLook(categoryName: string | undefined, sameCategory = 0): LookPlacement {
  const slot = (categoryName && SLOTS[categoryName]) || FREE_SLOT;
  const shift = (sameCategory % 4) * STEP;
  return {
    posX: slot.x + shift - LOOK_ITEM.width / 2,
    posY: slot.y + shift - LOOK_ITEM.height / 2,
    scale: slot.scale,
  };
}

/** Lays out a whole look like a flat lay: clothes on the left, layer beside them,
 *  shoes and accessories on the right. Lowest layer first. */
export function autoLayoutOutfit(garments: { id: string; categoryName?: string }[]) {
  const order = (name = '') =>
    (LAYER_ORDER.indexOf(name) + LAYER_ORDER.length) % LAYER_ORDER.length;
  const placed = new Map<string | undefined, number>();
  return [...garments]
    .sort((a, b) => order(a.categoryName) - order(b.categoryName))
    .map(({ id, categoryName }, zIndex) => {
      const sameCategory = placed.get(categoryName) ?? 0;
      placed.set(categoryName, sameCategory + 1);
      return {
        garmentId: id,
        ...placeInLook(categoryName, sameCategory),
        zIndex,
        rotation: 0,
      };
    });
}
