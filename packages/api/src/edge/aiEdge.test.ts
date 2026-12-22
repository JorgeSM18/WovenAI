import { describe, expect, it } from 'vitest';

import { classificationSchema } from './classifyGarment';
import { weatherSnapshotSchema } from './getWeather';

describe('classificationSchema', () => {
  const nothing = {
    item: null,
    categoryName: null,
    colorName: null,
    pattern: null,
    material: null,
    season: null,
    style: null,
  };

  it('accepts a full suggestion and an empty one', () => {
    expect(
      classificationSchema.parse({ ...nothing, item: 'shirt', categoryName: 'Tops' }).categoryName,
    ).toBe('Tops');
    expect(classificationSchema.parse(nothing)).toEqual(nothing);
  });

  it('rejects a malformed payload', () => {
    expect(() => classificationSchema.parse({ categoryName: 'Tops' })).toThrow();
  });
});

describe('weatherSnapshotSchema', () => {
  it('accepts a snapshot with a null temperature', () => {
    expect(
      weatherSnapshotSchema.parse({
        date: '2026-09-01',
        temp_c: null,
        condition: 'Rain',
        location: 'Lisbon',
      }).condition,
    ).toBe('Rain');
  });
});
