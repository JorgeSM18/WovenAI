export type TripPlanDay = {
  date: string; // YYYY-MM-DD
  garmentIds: string[];
  /** Short reason for the look (e.g. weather), if the AI gave one. */
  note: string | null;
};

export type TripPlan = {
  days: TripPlanDay[];
  /** Unique garments across all days: the suitcase. */
  packing: string[];
};

/**
 * Turns an AI packing proposal into a trustworthy plan: keeps only the trip's
 * dates and the user's own garments, drops duplicates and empty days, orders
 * days by date and derives the suitcase (each garment once). The AI output is
 * never used as-is.
 */
export function sanitizeTripPlan(
  raw: { days: { date: string; garmentIds: string[]; note?: string | null }[] },
  allowed: { dates: string[]; garmentIds: string[] },
): TripPlan {
  const dates = new Set(allowed.dates);
  const garments = new Set(allowed.garmentIds);
  const byDate = new Map<string, TripPlanDay>();

  for (const day of raw.days) {
    if (!dates.has(day.date) || byDate.has(day.date)) continue;
    const ids = [...new Set(day.garmentIds.filter((id) => garments.has(id)))];
    if (ids.length === 0) continue;
    byDate.set(day.date, { date: day.date, garmentIds: ids, note: day.note?.trim() || null });
  }

  const days = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const packing = [...new Set(days.flatMap((day) => day.garmentIds))];
  return { days, packing };
}
