import { describe, expect, it } from 'vitest';

import { applyTripPlan } from './tripPlan';

const plan = {
  days: [
    { date: '2026-10-02', garmentIds: ['a', 'b'], note: null },
    { date: '2026-10-03', garmentIds: ['a', 'c'], note: 'Lluvia' },
  ],
  packing: ['a', 'b', 'c'],
};

function fakeOps() {
  const calls: string[] = [];
  let next = 0;
  return {
    calls,
    ops: {
      saveOutfit: async (input: { name: string; items: { garmentId: string }[] }) => {
        calls.push(`save ${input.name} [${input.items.map((i) => i.garmentId).join(',')}]`);
        next += 1;
        return `o${next}`;
      },
      assignDay: async (date: string, outfitId: string) => {
        calls.push(`assign ${date} ${outfitId}`);
      },
      packGarment: async (garmentId: string) => {
        calls.push(`pack ${garmentId}`);
      },
    },
  };
}

describe('applyTripPlan', () => {
  it('saves a named look per day, assigns it, then packs missing garments', async () => {
    const { calls, ops } = fakeOps();
    await applyTripPlan(plan, 'Lisboa', new Set(['b']), ops);
    expect(calls).toEqual([
      'save Lisboa · 2 oct [a,b]',
      'assign 2026-10-02 o1',
      'save Lisboa · 3 oct [a,c]',
      'assign 2026-10-03 o2',
      'pack a',
      'pack c',
    ]);
  });

  it('stops at the first failure', async () => {
    const { calls, ops } = fakeOps();
    const failing = {
      ...ops,
      assignDay: async () => {
        throw new Error('rpc failed');
      },
    };
    await expect(applyTripPlan(plan, 'Lisboa', new Set(), failing)).rejects.toThrow('rpc failed');
    expect(calls).toEqual(['save Lisboa · 2 oct [a,b]']);
  });
});
