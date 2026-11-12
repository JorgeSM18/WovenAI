import { describe, expect, it } from 'vitest';

import { autoLayoutOutfit, matchLabel } from './outfit';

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
  it('lays items out in a 3-column grid, in order', () => {
    const layout = autoLayoutOutfit(['a', 'b', 'c', 'd']);
    expect(layout.map(({ posX, posY }) => [posX, posY])).toEqual([
      [20, 20],
      [145, 20],
      [270, 20],
      [20, 185],
    ]);
    expect(layout.every((item) => item.scale === 1 && item.rotation === 0)).toBe(true);
    expect(layout.map((item) => item.zIndex)).toEqual([0, 1, 2, 3]);
    expect(layout.map((item) => item.garmentId)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('fits the phone-width canvas (390px) with 110px items', () => {
    expect(
      Math.max(
        ...autoLayoutOutfit(Array.from({ length: 9 }, (_, i) => String(i))).map(
          (item) => item.posX + 110,
        ),
      ),
    ).toBeLessThanOrEqual(390);
  });
});
