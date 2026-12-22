import { describe, expect, it } from 'vitest';

import { wardrobeColumns, wardrobeRows } from './wardrobeRows';

const tops = ['a', 'b', 'c'].map((id) => ({ id, categoryName: 'Tops' }));
const shoes = { id: 's', categoryName: 'Footwear' };
const shape = (rows: ReturnType<typeof wardrobeRows>) =>
  rows.map((row) =>
    row.type === 'header' ? row.title : row.items.map((item) => item.id).join(''),
  );

describe('wardrobeRows', () => {
  it('fills a plain grid', () => {
    expect(shape(wardrobeRows([...tops, shoes], [], 'editorial', 2))).toEqual(['ab', 'cs']);
  });

  it('groups by category', () => {
    expect(shape(wardrobeRows([...tops, shoes], [], 'categories', 2))).toEqual([
      'Parte de arriba',
      'ab',
      'c',
      'Calzado',
      's',
    ]);
  });

  it('adds related results under their own title', () => {
    expect(shape(wardrobeRows([], [shoes], 'compact', 2))).toEqual([
      'Parecido a lo que buscas',
      's',
    ]);
  });
});

it('gives more columns to denser views and wider screens', () => {
  expect(wardrobeColumns(340, 'editorial')).toBe(1);
  expect(wardrobeColumns(340, 'compact')).toBe(3);
  expect(wardrobeColumns(960, 'editorial')).toBe(4);
  expect(wardrobeColumns(960, 'compact')).toBe(8);
});
