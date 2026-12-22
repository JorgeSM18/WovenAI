import { describe, expect, it } from 'vitest';

import { autoLayoutOutfit, LOOK_CANVAS, LOOK_ITEM, matchLabel, placeInLook } from './outfit';

describe('matchLabel', () => {
  it('maps score ranges to labels', () => {
    expect(matchLabel(92)).toBe('Combinación excelente');
    expect(matchLabel(85)).toBe('Combinación excelente');
    expect(matchLabel(70)).toBe('Muy buena combinación');
    expect(matchLabel(55)).toBe('Combinación correcta');
    expect(matchLabel(20)).toBe('Combinación arriesgada');
  });
});

describe('autoLayoutOutfit', () => {
  const look = [
    { id: 'shoes', categoryName: 'Footwear' },
    { id: 'shirt', categoryName: 'Tops' },
    { id: 'shirt2', categoryName: 'Tops' },
    { id: 'trousers', categoryName: 'Bottoms' },
    { id: 'coat', categoryName: 'Outerwear' },
    { id: 'odd' },
  ];

  it('keeps every garment, with unique layers and distinct spots', () => {
    const layout = autoLayoutOutfit(look);
    expect(layout.map((item) => item.garmentId).sort()).toEqual(look.map((g) => g.id).sort());
    expect(layout.map((item) => item.zIndex)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(new Set(layout.map((item) => `${item.posX},${item.posY}`)).size).toBe(look.length);
  });

  it('stays inside the canvas for one garment of each category', () => {
    for (const categoryName of [
      'Tops',
      'Bottoms',
      'Dresses',
      'Outerwear',
      'Footwear',
      'Bags',
      'Accessories',
    ]) {
      const { posX, posY, scale } = placeInLook(categoryName);
      const [cx, cy] = [posX + LOOK_ITEM.width / 2, posY + LOOK_ITEM.height / 2];
      const [halfW, halfH] = [(LOOK_ITEM.width * scale) / 2, (LOOK_ITEM.height * scale) / 2];
      expect(cx - halfW).toBeGreaterThanOrEqual(0);
      expect(cy - halfH).toBeGreaterThanOrEqual(0);
      expect(cx + halfW).toBeLessThanOrEqual(LOOK_CANVAS.width);
      expect(cy + halfH).toBeLessThanOrEqual(LOOK_CANVAS.height);
    }
  });
});
