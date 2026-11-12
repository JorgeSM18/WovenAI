import type { ClassificationResult } from '@woven/api';
import {
  categoryLabel,
  colorLabel,
  SEASONS,
  type Category,
  type Color,
  type Season,
} from '@woven/core';

export type GarmentSuggestion = {
  categoryId: string | null;
  colorId: string | null;
  season: Season | null;
  /** Spanish name built from category + color (e.g. "Calzado negro"), or null. */
  name: string | null;
};

/** Maps the AI classification (English reference names) onto the user's
 *  reference data. Returns null when the AI recognised nothing usable. */
export function applyClassification(
  result: ClassificationResult,
  categories: Category[],
  colors: Color[],
): GarmentSuggestion | null {
  if (!result.categoryName && !result.colorName) return null;
  const category = categories.find(
    (c) => c.name.toLowerCase() === result.categoryName?.toLowerCase(),
  );
  const color = colors.find((c) => c.name.toLowerCase() === result.colorName?.toLowerCase());
  const season = SEASONS.find((s) => s.value === result.season)?.value ?? null;
  // Spanish order: category then color.
  const name =
    [category && categoryLabel(category.name), color && colorLabel(color.name).toLowerCase()]
      .filter(Boolean)
      .join(' ') || null;
  return { categoryId: category?.id ?? null, colorId: color?.id ?? null, season, name };
}
