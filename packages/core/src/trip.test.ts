import { describe, expect, it } from 'vitest';

import {
  enumerateDates,
  formatForecast,
  formatTripDay,
  formatTripRange,
  tripStatus,
  upcomingFirst,
  validateTripDraft,
} from './trip';

const base = { destination: 'Lisbon', startDate: '2026-09-01', endDate: '2026-09-05' };

describe('validateTripDraft', () => {
  it('accepts a well-formed draft', () => {
    expect(validateTripDraft(base)).toBeNull();
  });

  it('requires a destination', () => {
    expect(validateTripDraft({ ...base, destination: '  ' })).toMatch(/destino/i);
  });

  it('rejects malformed dates', () => {
    expect(validateTripDraft({ ...base, startDate: '01-09-2026' })).toMatch(/fecha de inicio/i);
    expect(validateTripDraft({ ...base, endDate: '2026-13-40' })).toMatch(/fecha de fin/i);
  });

  it('rejects an end date before the start date', () => {
    expect(validateTripDraft({ ...base, startDate: '2026-09-05', endDate: '2026-09-01' })).toMatch(
      /igual o posterior/i,
    );
  });
});

describe('enumerateDates', () => {
  it('lists dates inclusive, crossing a month boundary', () => {
    expect(enumerateDates('2026-09-29', '2026-10-02')).toEqual([
      '2026-09-29',
      '2026-09-30',
      '2026-10-01',
      '2026-10-02',
    ]);
  });

  it('returns a single day when start equals end', () => {
    expect(enumerateDates('2026-09-01', '2026-09-01')).toEqual(['2026-09-01']);
  });

  it('returns [] for an inverted or invalid range', () => {
    expect(enumerateDates('2026-09-05', '2026-09-01')).toEqual([]);
    expect(enumerateDates('bad', '2026-09-01')).toEqual([]);
  });
});

describe('trip formatting', () => {
  it('formats a day in Spanish, optionally with the year', () => {
    expect(formatTripDay('2026-10-02')).toBe('2 oct');
    expect(formatTripDay('2026-10-02', true)).toBe('2 oct 2026');
  });

  it('adds years only when the range leaves the current year', () => {
    expect(formatTripRange('2026-10-02', '2026-10-05', 2026)).toBe('2 oct — 5 oct');
    expect(formatTripRange('2026-12-30', '2027-01-02', 2026)).toBe('30 dic 2026 — 2 ene 2027');
  });

  it('formats a forecast from whichever parts exist', () => {
    expect(formatForecast({ temp_c: 17.6, condition: 'Lluvia' })).toBe('18°C · Lluvia');
    expect(formatForecast({ temp_c: null, condition: 'Sol' })).toBe('Sol');
    expect(formatForecast({ temp_c: null, condition: null })).toBeNull();
    expect(formatForecast(undefined)).toBeNull();
  });
});

describe('tripStatus and units', () => {
  it('derives the status from the dates, both ends included', () => {
    expect(tripStatus('2026-10-12', '2026-10-15', '2026-10-11')).toBe('upcoming');
    expect(tripStatus('2026-10-12', '2026-10-15', '2026-10-12')).toBe('active');
    expect(tripStatus('2026-10-12', '2026-10-15', '2026-10-15')).toBe('active');
    expect(tripStatus('2026-10-12', '2026-10-15', '2026-10-16')).toBe('past');
  });

  it('lists what is coming first, then past trips from the latest back', () => {
    const trips = (['past', 'past', 'active', 'upcoming'] as const).map((status, id) => ({
      id,
      status,
    }));
    expect(upcomingFirst(trips).map(({ id }) => id)).toEqual([2, 3, 1, 0]);
  });

  it('formats the forecast in the chosen units', () => {
    expect(formatForecast({ temp_c: 20, condition: null }, 'imperial')).toBe('68°F');
  });

  it('rejects trips that are too long', () => {
    const draft = { destination: 'Lima', startDate: '2026-01-01', endDate: '2026-12-31' };
    expect(validateTripDraft(draft)).toMatch(/60 días/);
  });
});
