import { describe, expect, it } from 'vitest';

import type { GarmentTraits } from './attributes';
import {
  missingForWeather,
  packingInsight,
  planTripOutfits,
  reviewOutfit,
  suggestCollections,
  suggestOutfit,
  wardrobeWhispers,
} from './stylist';

const garment = (id: string, categoryName: string, extra: Partial<GarmentTraits> = {}) => ({
  id,
  name: id,
  categoryName,
  colorName: 'Black',
  season: null,
  pattern: 'solid' as const,
  materials: [],
  styles: [],
  isFavorite: false,
  idleSince: '2026-10-01T00:00:00Z',
  ...extra,
});

const tee = garment('tee', 'Tops', { colorName: 'White' });
const jeans = garment('jeans', 'Bottoms', { colorName: 'Navy' });
const boots = garment('boots', 'Footwear');
const coat = garment('coat', 'Outerwear');
const wardrobe = [tee, jeans, boots, coat];
const rain = { tempC: 16, condition: 'Lluvia' };
const mild = { tempC: 20, condition: 'Despejado' };

describe('reviewOutfit', () => {
  it('gives a complete neutral look full marks', () => {
    expect(reviewOutfit([tee, jeans, boots], wardrobe)).toMatchObject({
      score: 100,
      conflicts: [],
      suggestions: [],
    });
  });

  it('proposes the garment of the wardrobe that completes the look', () => {
    const review = reviewOutfit([tee, jeans], wardrobe);
    expect(review.score).toBeLessThan(100);
    expect(review.suggestions).toEqual([
      { text: 'Falta el calzado: prueba con «boots».', garmentId: 'boots' },
    ]);
  });

  it('says what is missing when the wardrobe has nothing for it', () => {
    expect(reviewOutfit([tee], [tee]).suggestions.map((s) => s.garmentId)).toEqual([null, null]);
  });

  it.each([
    ['clashing colors', { colorName: 'Red' }, { colorName: 'Green' }],
    ['two prints', { pattern: 'floral' as const }, { pattern: 'striped' as const }],
    ['opposite seasons', { season: 'summer' as const }, { season: 'winter' as const }],
    ['formal with sporty', { styles: ['formal'] }, { styles: ['sporty'] }],
    ['silk with wool', { materials: ['Silk'] }, { materials: ['Wool'] }],
  ])('flags %s', (_name, a, b) => {
    const look = [garment('a', 'Tops', a), garment('b', 'Bottoms', b), boots];
    const review = reviewOutfit(look, look);
    expect(review.conflicts).toHaveLength(1);
    expect(review.score).toBeLessThan(100);
  });

  it('flags two garments that cannot be worn together', () => {
    const look = [tee, jeans, garment('skirt', 'Bottoms'), boots];
    expect(reviewOutfit(look, look).score).toBeLessThanOrEqual(70);
  });
});

describe('suggestOutfit', () => {
  it('needs a top and a bottom, or a dress', () => {
    expect(suggestOutfit([tee, boots, coat], { date: '2026-12-22' })).toBeNull();
    const dress = garment('dress', 'Dresses');
    expect(suggestOutfit([dress], { date: '2026-12-22' })).toEqual([dress]);
  });

  it('adds a layer only when the weather asks for it', () => {
    const ids = (weather: typeof rain) =>
      suggestOutfit(wardrobe, { date: '2026-12-22', weather })?.map((g) => g.id);
    expect(ids(rain)).toEqual(['tee', 'jeans', 'coat', 'boots']);
    expect(ids(mild)).toEqual(['tee', 'jeans', 'boots']);
  });

  it('respects the preferred styles, written in Spanish', () => {
    const sporty = garment('hoodie', 'Tops', { colorName: 'White', styles: ['sporty'] });
    for (const date of ['2026-12-22', '2026-12-23', '2026-12-24']) {
      const look = suggestOutfit([tee, sporty, jeans], { date, preferredStyles: ['Deportivo'] });
      expect(look).toContain(sporty);
    }
  });

  it('does not repeat what was worn yesterday if there is an alternative', () => {
    const worn = garment('worn', 'Tops', { idleSince: '2026-12-21T10:00:00Z' });
    const looks = ['2026-12-22', '2026-12-23'].map((date) =>
      suggestOutfit([worn, tee, jeans], { date }),
    );
    expect(looks[0]).toContain(tee);
  });

  it('stays fast with a large wardrobe', () => {
    const many = Array.from({ length: 1000 }, (_, i) =>
      garment(`g${i}`, ['Tops', 'Bottoms', 'Footwear', 'Dresses', 'Outerwear'][i % 5] ?? 'Tops'),
    );
    const started = Date.now();
    suggestOutfit(many, { date: '2026-12-22', weather: rain });
    expect(Date.now() - started).toBeLessThan(1000);
  });
});

describe('trip planning', () => {
  const shirt = garment('shirt', 'Tops', { colorName: 'Beige' });

  it('reuses the suitcase but alternates the main garment', () => {
    const days = ['01', '02', '03'].map((d) => ({ date: `2026-07-${d}`, weather: mild }));
    const plan = planTripOutfits([...wardrobe, shirt], days);
    const tops = plan.days.map((day) => day.garments[0]?.id);
    expect(plan.days).toHaveLength(3);
    expect(tops[0]).not.toBe(tops[1]);
    expect(tops[1]).not.toBe(tops[2]);
    expect(plan.packing.sort()).toEqual(['boots', 'jeans', 'shirt', 'tee']);
  });

  it('plans nothing without wearable garments', () => {
    expect(planTripOutfits([boots], [{ date: '2026-07-01', weather: null }]).days).toEqual([]);
  });

  it('marks a look without a layer as incomplete on rainy or cold days', () => {
    expect(missingForWeather([tee, jeans], rain)).toMatch(/lluvia/);
    expect(missingForWeather([tee, coat], rain)).toBeNull();
    expect(missingForWeather([tee, jeans], mild)).toBeNull();
    expect(missingForWeather([tee, jeans], null)).toBeNull();
  });

  it('suggests packing the layer the forecast asks for', () => {
    const days = [{ label: '12 oct', weather: rain }];
    expect(packingInsight(wardrobe, new Set(['tee']), days)?.garmentId).toBe('coat');
    expect(packingInsight(wardrobe, new Set(['coat']), days)).toBeNull();
    expect(packingInsight([tee], new Set(['tee']), days)?.garmentId).toBeNull();
  });
});

describe('insights', () => {
  it('stays quiet with a tiny wardrobe', () => {
    expect(wardrobeWhispers([tee])).toEqual([]);
  });

  it('describes dominant color and forgotten garments', () => {
    const many = Array.from({ length: 6 }, (_, i) => garment(`t${i}`, 'Tops'));
    const whispers = wardrobeWhispers([...many, jeans, boots, coat], new Date('2026-12-22'));
    expect(whispers[0]).toBe('El 89 % de tu armario es de color negro.');
    expect(whispers.at(-1)).toMatch(/^9 prendas llevan más de 60 días/);
  });

  it('proposes collections that do not exist yet', () => {
    const summer = Array.from({ length: 4 }, (_, i) =>
      garment(`s${i}`, 'Tops', { season: 'summer', colorName: 'Red' }),
    );
    expect(suggestCollections([...summer, coat], [])[0]?.name).toBe('Verano');
    expect(suggestCollections([...summer, coat], ['verano '])).toEqual([]);
  });
});
