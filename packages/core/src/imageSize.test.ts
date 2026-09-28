import { describe, expect, it } from 'vitest';

import { fitWithin } from './imageSize';

describe('fitWithin', () => {
  it('keeps images already within the limit', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(2048, 1000)).toEqual({ width: 2048, height: 1000 });
  });

  it('scales the long edge down to the limit, keeping the ratio', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(3000, 6000)).toEqual({ width: 1024, height: 2048 });
  });
});
