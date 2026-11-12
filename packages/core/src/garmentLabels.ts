import type { Season } from './reference';
import { formatTripDay } from './trip';

/** Spanish labels for garment enums (DB values stay in English). */
export const SEASONS: { value: Season; label: string }[] = [
  { value: 'spring', label: 'Primavera' },
  { value: 'summer', label: 'Verano' },
  { value: 'fall', label: 'Otoño' },
  { value: 'winter', label: 'Invierno' },
];

export const seasonLabel = (season: Season) =>
  SEASONS.find((option) => option.value === season)?.label ?? season;

// Reference data is stored in English (the AI classifier matches on those names);
// only the display is translated. Unknown names fall back to the stored value.
const CATEGORY_LABELS: Record<string, string> = {
  Tops: 'Parte de arriba',
  Bottoms: 'Parte de abajo',
  Outerwear: 'Abrigos',
  Dresses: 'Vestidos',
  Footwear: 'Calzado',
  Bags: 'Bolsos',
  Accessories: 'Accesorios',
};

const COLOR_LABELS: Record<string, string> = {
  Black: 'Negro',
  White: 'Blanco',
  Grey: 'Gris',
  Navy: 'Azul marino',
  Blue: 'Azul',
  'Light Blue': 'Azul claro',
  Red: 'Rojo',
  Pink: 'Rosa',
  Green: 'Verde',
  Olive: 'Verde oliva',
  Yellow: 'Amarillo',
  Orange: 'Naranja',
  Brown: 'Marrón',
  Beige: 'Beige',
  Purple: 'Morado',
};

export const categoryLabel = (name: string) => CATEGORY_LABELS[name] ?? name;
export const colorLabel = (name: string) => COLOR_LABELS[name] ?? name;

export const STATUS_LABELS = {
  processing: 'Procesando',
  active: 'Activa',
  archived: 'Archivada',
} as const;

/** Wardrobe search: case-insensitive match on the garment name or its (Spanish)
 *  category label. An empty query matches everything. */
export function matchesWardrobeQuery(
  item: { name: string; categoryName?: string | null },
  query: string,
): boolean {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  return (
    item.name.toLowerCase().includes(term) ||
    Boolean(item.categoryName && categoryLabel(item.categoryName).toLowerCase().includes(term))
  );
}

/** "Hoy" / "Ayer" / "12 oct" (with the year if it isn't the current one), or
 *  "Nunca" — the garment detail's "last worn" line. Compares local calendar days. */
export function formatLastWorn(isoTimestamp: string | null, now: Date = new Date()): string {
  if (!isoTimestamp) return 'Nunca';
  const worn = new Date(isoTimestamp);
  const day = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((day(now).getTime() - day(worn).getTime()) / 86_400_000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  const iso = `${worn.getFullYear()}-${String(worn.getMonth() + 1).padStart(2, '0')}-${String(worn.getDate()).padStart(2, '0')}`;
  return formatTripDay(iso, worn.getFullYear() !== now.getFullYear());
}
