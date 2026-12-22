import { describe, expect, it } from 'vitest';

import { mergeSuggestion } from './useGarmentDraft';

const empty = {
  name: '',
  categoryId: null,
  colorId: null,
  season: null,
  pattern: null,
  styles: [],
  fabricIds: [],
};
const suggestion = {
  name: 'Camisa azul',
  categoryId: 'tops',
  colorId: 'blue',
  season: null,
  pattern: 'solid' as const,
  styles: ['casual'],
  fabricIds: [],
};

describe('mergeSuggestion', () => {
  it('fills what the user has not touched', () => {
    expect(mergeSuggestion(empty, suggestion, new Set())).toEqual(suggestion);
  });

  it('never overwrites what the user typed or cleared', () => {
    const typed = { ...empty, name: 'Mi camisa', season: 'summer' as const };
    const merged = mergeSuggestion(typed, suggestion, new Set(['name', 'season', 'styles']));
    expect(merged).toMatchObject({ name: 'Mi camisa', season: 'summer', styles: [] });
  });

  it('a later suggestion refines the first one, and its gaps erase nothing', () => {
    const first = mergeSuggestion(empty, { ...suggestion, name: 'Camisa' }, new Set());
    const second = { ...suggestion, categoryId: null, name: 'Camisa azul' };
    expect(mergeSuggestion(first, second, new Set())).toMatchObject({
      name: 'Camisa azul',
      categoryId: 'tops',
    });
  });
});
