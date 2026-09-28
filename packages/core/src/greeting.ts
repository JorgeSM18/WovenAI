/** Time-of-day greeting for Home (local hour, 0–23). */
export function greeting(hour: number): string {
  if (hour < 12) return 'Buenos días';
  if (hour < 21) return 'Buenas tardes';
  return 'Buenas noches';
}
