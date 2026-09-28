import { describe, expect, it } from 'vitest';

import { greeting } from './greeting';

describe('greeting', () => {
  it('switches at noon and at 21h', () => {
    expect(greeting(0)).toBe('Buenos días');
    expect(greeting(11)).toBe('Buenos días');
    expect(greeting(12)).toBe('Buenas tardes');
    expect(greeting(20)).toBe('Buenas tardes');
    expect(greeting(21)).toBe('Buenas noches');
  });
});
