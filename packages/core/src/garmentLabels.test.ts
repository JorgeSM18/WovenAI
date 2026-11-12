import { describe, expect, it } from 'vitest';

import {
  categoryLabel,
  colorLabel,
  formatLastWorn,
  matchesWardrobeQuery,
  seasonLabel,
} from './garmentLabels';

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

describe('formatLastWorn', () => {
  const now = new Date(2026, 8, 29, 18, 0); // 29 Sep 2026, local time

  it('says never / today / yesterday', () => {
    expect(formatLastWorn(null, now)).toBe('Nunca');
    expect(formatLastWorn(new Date(2026, 8, 29, 8, 0).toISOString(), now)).toBe('Hoy');
    expect(formatLastWorn(new Date(2026, 8, 28, 23, 0).toISOString(), now)).toBe('Ayer');
  });

  it('shows the date, with the year only when it differs', () => {
    expect(formatLastWorn(new Date(2026, 5, 3, 12, 0).toISOString(), now)).toBe('3 jun');
    expect(formatLastWorn(new Date(2025, 11, 24, 12, 0).toISOString(), now)).toBe('24 dic 2025');
  });
});
