import type { ClassificationResult } from '@woven/api';
import {
  categoryLabel,
  colorLabel,
  describeItem,
  SEASONS,
  toPattern,
  type Category,
  type Color,
  type Fabric,
  type Pattern,
  type Season,
} from '@woven/core';

export type GarmentSuggestion = {
  categoryId: string | null;
  colorId: string | null;
  season: Season | null;
  pattern: Pattern | null;
  styles: string[];
  fabricIds: string[];
  /** Spanish name ("Camiseta blanca de rayas"), or null. */
  name: string | null;
};

const byName = <T extends { name: string }>(items: T[], name: string | null): T | undefined =>
  name ? items.find((item) => item.name.toLowerCase() === name.toLowerCase()) : undefined;

/** Maps the AI classification (English reference names) onto the user's
 *  reference data. Returns null when the AI recognised nothing usable. */
export function applyClassification(
  result: ClassificationResult,
  reference: { categories: Category[]; colors: Color[]; fabrics: Fabric[] },
): GarmentSuggestion | null {
  const category = byName(reference.categories, result.categoryName);
  const color = byName(reference.colors, result.colorName);
  const fabric = byName(reference.fabrics, result.material);
  if (!category && !color) return null;
  const pattern = toPattern(result.pattern);
  const spanishColor = color ? colorLabel(color.name) : null;
  return {
    categoryId: category?.id ?? null,
    colorId: color?.id ?? null,
    season: SEASONS.find((s) => s.value === result.season)?.value ?? null,
    pattern,
    styles: result.style ? [result.style] : [],
    fabricIds: fabric ? [fabric.id] : [],
    name:
      describeItem(result.item, spanishColor, pattern) ??
      ([category && categoryLabel(category.name), spanishColor?.toLowerCase()]
        .filter(Boolean)
        .join(' ') ||
        null),
  };
}
