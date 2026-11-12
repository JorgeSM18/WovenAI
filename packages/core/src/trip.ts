export type TripStatus = 'upcoming' | 'active' | 'past';

export type Trip = {
  id: string;
  destination: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: TripStatus;
};

export type TripDraft = {
  destination: string;
  startDate: string;
  endDate: string;
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time);
}

/** Validates a trip draft. Returns an error message, or null when valid. */
export function validateTripDraft(draft: TripDraft): string | null {
  if (draft.destination.trim().length === 0) return 'Añade un destino.';
  if (!isValidDate(draft.startDate)) return 'La fecha de inicio no es válida.';
  if (!isValidDate(draft.endDate)) return 'La fecha de fin no es válida.';
  if (draft.startDate > draft.endDate)
    return 'La fecha de fin debe ser igual o posterior a la de inicio.';
  return null;
}

/** All dates (YYYY-MM-DD) from start to end inclusive; [] if the range is invalid. */
export function enumerateDates(startDate: string, endDate: string): string[] {
  if (!isValidDate(startDate) || !isValidDate(endDate) || startDate > endDate) return [];
  const dates: string[] = [];
  const current = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  while (current <= end) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

export const TRIP_STATUS_LABELS: Record<TripStatus, string> = {
  upcoming: 'Próximo',
  active: 'En curso',
  past: 'Pasado',
};

const MONTHS_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

/** "2024-10-12" → "12 oct" (no Intl dependency: Hermes-safe), with the year when asked. */
export function formatTripDay(iso: string, withYear = false): string {
  const [year, month, day] = iso.split('-');
  const monthName = MONTHS_ES[Number(month) - 1] ?? '';
  return `${Number(day)} ${monthName}${withYear ? ` ${year}` : ''}`;
}

/** "12 oct — 15 oct"; adds years when the trip isn't entirely in `currentYear`,
 *  so trips in different years aren't indistinguishable. */
export function formatTripRange(startDate: string, endDate: string, currentYear: number): string {
  const year = String(currentYear);
  const withYear = startDate.slice(0, 4) !== year || endDate.slice(0, 4) !== year;
  return `${formatTripDay(startDate, withYear)} — ${formatTripDay(endDate, withYear)}`;
}

/** "18°C · Lluvia", or whichever part exists; null when there's no forecast. */
export function formatForecast(
  forecast: { temp_c: number | null; condition: string | null } | undefined,
): string | null {
  if (!forecast) return null;
  const parts = [
    forecast.temp_c != null ? `${Math.round(forecast.temp_c)}°C` : null,
    forecast.condition,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}
