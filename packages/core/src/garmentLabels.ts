import { fabricLabel, patternLabel, styleLabel } from './attributes';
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

/** The optional attributes a garment has, ready to show in its detail. */
export function garmentAttributes(garment: {
  pattern: string | null;
  materials: string[];
  season: Season | null;
  styles: string[];
}): { label: string; value: string }[] {
  return [
    { label: 'Estampado', value: garment.pattern ? patternLabel(garment.pattern) : '' },
    { label: 'Material', value: garment.materials.map(fabricLabel).join(', ') },
    { label: 'Temporada', value: garment.season ? seasonLabel(garment.season) : '' },
    { label: 'Estilo', value: garment.styles.map(styleLabel).join(', ') },
  ].filter(({ value }) => value !== '');
}

/** Lowercase without accents, so "algodon" finds "Algodón". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Wardrobe search over the name and every (Spanish) attribute label: each word
 *  of the query must appear somewhere. An empty query matches everything. */
export function matchesWardrobeQuery(
  item: {
    name: string;
    categoryName?: string | null;
    colorName?: string | null;
    season?: Season | null;
    pattern?: string | null;
    materials?: string[];
    styles?: string[];
  },
  query: string,
): boolean {
  const haystack = normalize(
    [
      item.name,
      item.categoryName && categoryLabel(item.categoryName),
      item.colorName && colorLabel(item.colorName),
      item.season && seasonLabel(item.season),
      item.pattern && patternLabel(item.pattern),
      ...(item.materials ?? []).map(fabricLabel),
      ...(item.styles ?? []).map(styleLabel),
    ]
      .filter(Boolean)
      .join(' '),
  );
  return normalize(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

export type WardrobeSort = 'recent' | 'name' | 'idle';
export const WARDROBE_SORTS: { value: WardrobeSort; label: string }[] = [
  { value: 'recent', label: 'Más recientes' },
  { value: 'name', label: 'Nombre' },
  { value: 'idle', label: 'Menos usadas' },
];

export type WardrobeFilter = {
  category: string | null;
  color: string | null;
  season: Season | null;
  favorites: boolean;
  sort: WardrobeSort;
};

export const NO_FILTER: WardrobeFilter = {
  category: null,
  color: null,
  season: null,
  favorites: false,
  sort: 'recent',
};

/** Applies the inventory filters and order. Items arrive newest first. */
export function filterWardrobe<
  T extends {
    name: string;
    categoryName: string;
    colorName: string;
    season: Season | null;
    isFavorite: boolean;
    idleSince: string;
  },
>(items: T[], filter: WardrobeFilter): T[] {
  const kept = items.filter(
    (item) =>
      (!filter.category || item.categoryName === filter.category) &&
      (!filter.color || item.colorName === filter.color) &&
      (!filter.season || item.season === filter.season) &&
      (!filter.favorites || item.isFavorite),
  );
  if (filter.sort === 'name') return kept.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  if (filter.sort === 'idle') return kept.sort((a, b) => a.idleSince.localeCompare(b.idleSince));
  return kept;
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
