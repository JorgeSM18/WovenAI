import { describe, expect, it } from 'vitest';

import { sanitizeTripPlan } from './tripPlan';

const allowed = { dates: ['2026-10-02', '2026-10-03'], garmentIds: ['a', 'b', 'c'] };

describe('sanitizeTripPlan', () => {
  it('keeps valid days in date order and builds the suitcase once per garment', () => {
    const plan = sanitizeTripPlan(
      {
        days: [
          { date: '2026-10-03', garmentIds: ['a', 'c'], note: ' Lluvia ' },
          { date: '2026-10-02', garmentIds: ['a', 'b'] },
        ],
      },
      allowed,
    );
    expect(plan.days.map((d) => d.date)).toEqual(['2026-10-02', '2026-10-03']);
    expect(plan.days[1]?.note).toBe('Lluvia');
    expect(plan.packing).toEqual(['a', 'b', 'c']);
  });

  it('drops foreign garments, unknown dates, repeated days and empty days', () => {
    const plan = sanitizeTripPlan(
      {
        days: [
          { date: '2026-10-02', garmentIds: ['a', 'a', 'zzz'] },
          { date: '2026-10-02', garmentIds: ['b'] },
          { date: '2030-01-01', garmentIds: ['b'] },
          { date: '2026-10-03', garmentIds: ['zzz'] },
        ],
      },
      allowed,
    );
    expect(plan.days).toEqual([{ date: '2026-10-02', garmentIds: ['a'], note: null }]);
    expect(plan.packing).toEqual(['a']);
  });
});
