import { describe, expect, it } from 'vitest';

import { describeItem } from './attributes';

describe('describeItem', () => {
  it.each([
    ['t-shirt', 'Blanco', 'striped', 'Camiseta blanca de rayas'],
    ['pair of jeans', 'Azul', 'solid', 'Vaqueros azules'],
    ['pair of boots', 'Negro', null, 'Botas negras'],
    ['dress', 'Azul marino', 'floral', 'Vestido azul marino de flores'],
    ['skirt', 'Verde', 'graphic', 'Falda verde'],
  ] as const)('%s + %s + %s → %s', (item, color, pattern, expected) => {
    expect(describeItem(item, color, pattern)).toBe(expected);
  });

  it('is null for an item it does not know', () => {
    expect(describeItem('spaceship', 'Negro', null)).toBeNull();
    expect(describeItem(null, null, null)).toBeNull();
  });
});
