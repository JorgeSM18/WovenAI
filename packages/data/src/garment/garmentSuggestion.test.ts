import { describe, expect, it } from 'vitest';

import { applyClassification } from './garmentSuggestion';

const categories = [
  { id: 'c1', name: 'Footwear' },
  { id: 'c2', name: 'Tops' },
];
const colors = [
  { id: 'k1', name: 'Black', hex: '#000000' },
  { id: 'k2', name: 'Navy', hex: '#1f2a44' },
];
const result = (overrides: object) => ({
  categoryName: null,
  colorName: null,
  season: null,
  style: [],
  confidence: 0.9,
  ...overrides,
});

describe('applyClassification', () => {
  it('maps names case-insensitively and builds a Spanish name', () => {
    expect(
      applyClassification(
        result({ categoryName: 'footwear', colorName: 'BLACK', season: 'winter' }),
        categories,
        colors,
      ),
    ).toEqual({ categoryId: 'c1', colorId: 'k1', season: 'winter', name: 'Calzado negro' });
  });

  it('keeps what matched when only part is recognised', () => {
    expect(applyClassification(result({ colorName: 'Navy' }), categories, colors)).toEqual({
      categoryId: null,
      colorId: 'k2',
      season: null,
      name: 'azul marino',
    });
  });

  it('returns null when nothing was recognised, and ignores unknown seasons', () => {
    expect(applyClassification(result({}), categories, colors)).toBeNull();
    expect(
      applyClassification(result({ categoryName: 'Tops', season: 'monsoon' }), categories, colors)
        ?.season,
    ).toBeNull();
  });
});
