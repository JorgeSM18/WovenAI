import { categoryLabel } from './garmentLabels';
import type { ViewDensity } from './profile';

/** Columns of the wardrobe grid for a content width in px. */
export function wardrobeColumns(width: number, density: ViewDensity): number {
  const [min, card] =
    density === 'editorial' ? [1, 240] : density === 'compact' ? [3, 120] : [2, 160];
  return Math.max(min, Math.floor(width / card));
}

export type WardrobeRow<T> =
  { type: 'header'; key: string; title: string } | { type: 'garments'; key: string; items: T[] };

/** The wardrobe as list rows, so one virtualized list serves the three views: a plain
 *  grid, or one group per category; then the results related to a search. */
export function wardrobeRows<T extends { id: string; categoryName: string }>(
  items: T[],
  related: T[],
  density: ViewDensity,
  columns: number,
): WardrobeRow<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const title = density === 'categories' ? categoryLabel(item.categoryName) : '';
    groups.set(title, [...(groups.get(title) ?? []), item]);
  }
  if (related.length > 0) groups.set('Parecido a lo que buscas', related);

  return [...groups].flatMap(([title, group]) => {
    const rows: WardrobeRow<T>[] = title ? [{ type: 'header', key: `h-${title}`, title }] : [];
    for (let start = 0; start < group.length; start += columns) {
      const row = group.slice(start, start + columns);
      rows.push({ type: 'garments', key: `${title}-${row[0]?.id}`, items: row });
    }
    return rows;
  });
}
