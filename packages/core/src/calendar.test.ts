import { describe, expect, it } from 'vitest';

import { monthGrid, shiftMonth, toIsoDate } from './calendar';

describe('monthGrid', () => {
  it('starts on Monday and pads the first week', () => {
    // 1 Sep 2026 is a Tuesday → one leading blank.
    const weeks = monthGrid(2026, 8);
    expect(weeks[0]).toEqual([
      null,
      '2026-09-01',
      '2026-09-02',
      '2026-09-03',
      '2026-09-04',
      '2026-09-05',
      '2026-09-06',
    ]);
  });

  it('contains every day once, in full weeks', () => {
    const weeks = monthGrid(2026, 1); // February 2026: 28 days
    const days = weeks.flat().filter(Boolean);
    expect(days).toHaveLength(28);
    expect(days.at(-1)).toBe('2026-02-28');
    expect(weeks.every((week) => week.length === 7)).toBe(true);
  });

  it('handles leap years', () => {
    expect(monthGrid(2028, 1).flat().filter(Boolean).at(-1)).toBe('2028-02-29');
  });
});

describe('shiftMonth / toIsoDate', () => {
  it('crosses year boundaries both ways', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
  });

  it('zero-pads month and day', () => {
    expect(toIsoDate(2026, 0, 5)).toBe('2026-01-05');
  });
});
