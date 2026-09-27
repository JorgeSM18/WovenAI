import { describe, expect, it } from 'vitest';

import { categoryLabel, colorLabel, matchesWardrobeQuery, seasonLabel } from './garmentLabels';

describe('garment labels', () => {
  it('translates known reference names and falls back to the stored name', () => {
    expect(categoryLabel('Footwear')).toBe('Calzado');
    expect(colorLabel('Navy')).toBe('Azul marino');
    expect(seasonLabel('fall')).toBe('Otoño');
    expect(categoryLabel('Swimwear')).toBe('Swimwear');
  });
});

describe('matchesWardrobeQuery', () => {
  const coat = { name: 'Abrigo de lana', categoryName: 'Outerwear' };

  it('matches everything on an empty query', () => {
    expect(matchesWardrobeQuery(coat, '   ')).toBe(true);
  });

  it('matches the name case-insensitively', () => {
    expect(matchesWardrobeQuery(coat, 'LANA')).toBe(true);
  });

  it('matches the Spanish category label, not only the stored English name', () => {
    expect(matchesWardrobeQuery(coat, 'abrigos')).toBe(true);
    expect(matchesWardrobeQuery({ name: 'Bolso', categoryName: null }, 'calzado')).toBe(false);
  });
});
