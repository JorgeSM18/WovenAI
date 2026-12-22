import { describe, expect, it } from 'vitest';

import { applyClassification } from './garmentSuggestion';

const reference = {
  categories: [
    { id: 'c1', name: 'Footwear' },
    { id: 'c2', name: 'Tops' },
  ],
  colors: [
    { id: 'k1', name: 'Black', hex: '#000000' },
    { id: 'k2', name: 'Navy', hex: '#1f2a44' },
  ],
  fabrics: [{ id: 'f1', name: 'Cotton' }],
};
const result = (overrides: object) => ({
  item: null,
  categoryName: null,
  colorName: null,
  pattern: null,
  material: null,
  season: null,
  style: null,
  ...overrides,
});

describe('applyClassification', () => {
  it('maps every attribute to the reference data and names the garment', () => {
    expect(
      applyClassification(
        result({
          item: 't-shirt',
          categoryName: 'tops',
          colorName: 'BLACK',
          pattern: 'striped',
          material: 'Cotton',
          season: 'summer',
          style: 'casual',
        }),
        reference,
      ),
    ).toEqual({
      categoryId: 'c2',
      colorId: 'k1',
      season: 'summer',
      pattern: 'striped',
      styles: ['casual'],
      fabricIds: ['f1'],
      name: 'Camiseta negra de rayas',
    });
  });

  it('keeps what matched when only part is recognised', () => {
    const suggestion = applyClassification(result({ colorName: 'Navy' }), reference);
    expect(suggestion).toMatchObject({ categoryId: null, colorId: 'k2', name: 'azul marino' });
    expect(applyClassification(result({ categoryName: 'Footwear' }), reference)?.name).toBe(
      'Calzado',
    );
  });

  it('returns null when nothing was recognised, and ignores unknown values', () => {
    expect(applyClassification(result({}), reference)).toBeNull();
    expect(applyClassification(result({ categoryName: 'Spaceships' }), reference)).toBeNull();
    expect(
      applyClassification(
        result({
          categoryName: 'Tops',
          season: 'monsoon',
          pattern: 'plasma',
          material: 'Kryptonite',
        }),
        reference,
      ),
    ).toMatchObject({ season: null, pattern: null, fabricIds: [] });
  });
});
