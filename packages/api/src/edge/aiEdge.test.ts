import { describe, expect, it } from 'vitest';

import { classificationSchema } from './classifyGarment';
import { weatherSnapshotSchema } from './getWeather';
import { outfitRecommendationSchema } from './recommendOutfit';
import { tripPlanResponseSchema } from './planTrip';

describe('classificationSchema', () => {
  it('accepts a full suggestion and an empty one', () => {
    expect(
      classificationSchema.parse({
        categoryName: 'Tops',
        colorName: 'Navy',
        season: 'summer',
        style: ['minimalist'],
        confidence: 0.82,
      }).categoryName,
    ).toBe('Tops');
    expect(
      classificationSchema.parse({
        categoryName: null,
        colorName: null,
        season: null,
        style: [],
        confidence: 0,
      }).confidence,
    ).toBe(0);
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

describe('outfitRecommendationSchema', () => {
  it('accepts a v2 response with a verdict', () => {
    const parsed = outfitRecommendationSchema.parse({
      matchScore: 82,
      verdict: 'Una combinación equilibrada y fácil de llevar.',
      suggestions: ['Añade un cinturón marrón'],
      conflicts: [],
    });
    expect(parsed.verdict).toBe('Una combinación equilibrada y fácil de llevar.');
  });

  it('keeps accepting v1 responses (no verdict) and the unavailable shape', () => {
    expect(
      outfitRecommendationSchema.parse({ matchScore: 70, suggestions: [], conflicts: [] }).verdict,
    ).toBeNull();
    expect(
      outfitRecommendationSchema.parse({
        matchScore: null,
        verdict: null,
        suggestions: [],
        conflicts: [],
      }).matchScore,
    ).toBeNull();
  });
});

describe('tripPlanResponseSchema', () => {
  it('accepts a proposal and the fallback shapes', () => {
    expect(
      tripPlanResponseSchema.parse({
        status: 'ok',
        days: [{ date: '2026-10-02', garmentIds: ['a'], note: 'Día de lluvia' }],
      }).days,
    ).toHaveLength(1);
    expect(tripPlanResponseSchema.parse({ status: 'unavailable', days: [] }).status).toBe(
      'unavailable',
    );
  });

  it('rejects an unknown status', () => {
    expect(() => tripPlanResponseSchema.parse({ status: 'maybe', days: [] })).toThrow();
  });
});
