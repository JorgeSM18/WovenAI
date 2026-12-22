export const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

/** Weekday initials, Monday first (Spanish convention). */
export const WEEKDAYS_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const pad = (value: number) => String(value).padStart(2, '0');

/** ISO date (YYYY-MM-DD) for a calendar day; `month` is 0-based. */
export function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

/** Today's date (or `date`'s) in the device's time zone, not UTC's. */
export const localIsoDate = (date = new Date()): string =>
  toIsoDate(date.getFullYear(), date.getMonth(), date.getDate());

/** A month as weeks of 7 cells (Monday first): ISO dates, or null for the
 *  padding before the 1st and after the last day. `month` is 0-based. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const leading = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7; // Monday = 0
  const cells: (string | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => toIsoDate(year, month, index + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let start = 0; start < cells.length; start += 7) weeks.push(cells.slice(start, start + 7));
  return weeks;
}

/** Moves a (year, 0-based month) by `delta` months. */
export function shiftMonth(year: number, month: number, delta: number) {
  const date = new Date(Date.UTC(year, month + delta, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}
