import { categoryLabel, colorLabel } from './garmentLabels';
import { fabricLabel, styleLabel, type GarmentTraits } from './attributes';
import type { Season } from './reference';

// Deterministic stylist: scores and builds looks from the garments' attributes.
// No AI service involved, so it is free, private, instant and works offline.

export type StylistSuggestion = {
  text: string;
  /** Garment of the wardrobe that solves it ("Aplicar" adds it to the look). */
  garmentId: string | null;
};

export type OutfitReview = {
  score: number; // 0..100
  verdict: string;
  suggestions: StylistSuggestion[];
  conflicts: string[];
};

export type TripPlanDay = {
  date: string; // YYYY-MM-DD
  garments: { id: string; categoryName: string }[];
  score: number;
  /** Short reason for the look (the weather), if there is one. */
  note: string | null;
};

export type TripPlan = {
  days: TripPlanDay[];
  /** Unique garments across all days: the suitcase. */
  packing: string[];
};

export type DayWeather = { tempC: number | null; condition: string | null };

const NEUTRALS = new Set(['Black', 'White', 'Grey', 'Navy', 'Beige', 'Brown']);
/** Hue (degrees) of the non-neutral reference colors. */
const HUES: Record<string, number> = {
  Red: 0,
  Orange: 25,
  Yellow: 50,
  Olive: 82,
  Green: 140,
  'Light Blue': 212,
  Blue: 220,
  Purple: 262,
  Pink: 330,
};
const TEXTURE_CLASHES: [string, string][] = [
  ['Silk', 'Wool'],
  ['Silk', 'Fleece'],
  ['Leather', 'Suede'],
  ['Linen', 'Wool'],
];
const FORMAL = new Set(['formal', 'elegant']);
const LAYERS = new Set(['Outerwear', 'Bags', 'Accessories']);

const isPatterned = (g: GarmentTraits) => g.pattern !== null && g.pattern !== 'solid';
const count = (garments: GarmentTraits[], category: string) =>
  garments.filter((g) => g.categoryName === category).length;

export const isRainy = (condition: string | null) =>
  condition !== null && /lluvia|llovizna|chubasco|tormenta|nieve|nevada/i.test(condition);
const COLD_C = 14;
const HOT_C = 25;
const needsLayer = (weather: DayWeather | null | undefined) =>
  Boolean(weather) &&
  (isRainy(weather?.condition ?? null) || (weather?.tempC != null && weather.tempC < COLD_C));

/** Two chromatic colors: near on the wheel or opposite go well; the rest clash. */
function clash(a: string, b: string): boolean {
  const hueA = HUES[a];
  const hueB = HUES[b];
  if (hueA === undefined || hueB === undefined || a === b) return false;
  const gap = Math.abs(hueA - hueB);
  const distance = Math.min(gap, 360 - gap);
  return distance > 60 && distance < 150;
}

function pairs<T>(items: T[]): [T, T][] {
  return items.flatMap((a, i) => items.slice(i + 1).map((b): [T, T] => [a, b]));
}

/** Points lost and why. Weights: color 30, structure 30, print 15, season 15, style 15, fabric 8. */
function analyse(garments: GarmentTraits[], weather?: DayWeather | null) {
  let penalty = 0;
  const conflicts: string[] = [];
  const add = (points: number, conflict?: string) => {
    penalty += points;
    if (conflict) conflicts.push(conflict);
  };

  const colors = [
    ...new Set(garments.map((g) => g.colorName).filter((name) => !NEUTRALS.has(name))),
  ];
  const clashing = pairs(colors).find(([a, b]) => clash(a, b));
  if (clashing) {
    const [a, b] = clashing;
    add(
      18,
      `${colorLabel(a)} y ${colorLabel(b).toLowerCase()} compiten entre sí; baja uno a neutro.`,
    );
  }
  if (colors.length > 2) add(12, 'Hay más de dos colores vivos en el look.');

  const patterned = garments.filter((g) => isPatterned(g) && !LAYERS.has(g.categoryName));
  if (patterned.length === 2) add(9, 'Dos estampados juntos: uno de ellos quedaría mejor liso.');
  if (patterned.length > 2) add(15, 'Demasiados estampados a la vez.');

  const bottoms = count(garments, 'Bottoms');
  const dresses = count(garments, 'Dresses');
  if (bottoms > 1 || dresses > 1 || count(garments, 'Footwear') > 1) {
    add(30, 'Hay prendas repetidas que no se pueden llevar a la vez.');
  } else if (dresses === 1 && bottoms === 1) {
    add(8, 'Un vestido no suele necesitar otra parte de abajo.');
  }

  const seasons = new Set(garments.map((g) => g.season));
  if (seasons.has('summer') && seasons.has('winter')) {
    add(15, 'Mezcla prendas de verano y de invierno.');
  }
  if (weather?.tempC != null) {
    const wrong: Season | null =
      weather.tempC >= HOT_C ? 'winter' : weather.tempC < COLD_C ? 'summer' : null;
    const off = wrong && garments.find((g) => g.season === wrong);
    if (off) {
      add(15, `${off.name} no es para ${Math.round(weather.tempC)} °C.`);
    }
  }

  const formal = garments.some((g) => g.styles.some((s) => FORMAL.has(s)));
  const sporty = garments.some(
    (g) => g.styles.includes('sporty') && !g.styles.some((s) => FORMAL.has(s)),
  );
  if (formal && sporty) add(13, 'Mezcla una prenda formal con otra deportiva.');

  const materials = new Set(garments.flatMap((g) => g.materials));
  const texture = TEXTURE_CLASHES.find(([a, b]) => materials.has(a) && materials.has(b));
  if (texture) {
    add(
      8,
      `Choque de texturas: ${fabricLabel(texture[0]).toLowerCase()} y ${fabricLabel(texture[1]).toLowerCase()}.`,
    );
  }

  const covered = dresses > 0 || (bottoms > 0 && count(garments, 'Tops') > 0);
  const missing: { categories: string[]; text: string; points: number }[] = [];
  if (!covered) {
    if (bottoms > 0) {
      missing.push({ categories: ['Tops'], text: 'Falta una parte de arriba', points: 18 });
    } else if (count(garments, 'Tops') > 0 || count(garments, 'Outerwear') > 0) {
      missing.push({ categories: ['Bottoms'], text: 'Falta una parte de abajo', points: 18 });
    } else {
      missing.push({
        categories: ['Dresses', 'Tops'],
        text: 'Falta la prenda principal',
        points: 18,
      });
    }
  }
  if (count(garments, 'Footwear') === 0) {
    missing.push({ categories: ['Footwear'], text: 'Falta el calzado', points: 8 });
  }
  if (needsLayer(weather) && count(garments, 'Outerwear') === 0) {
    missing.push({
      categories: ['Outerwear'],
      text: isRainy(weather?.condition ?? null)
        ? 'Se espera lluvia: añade una capa'
        : 'Hará frío: añade una capa',
      points: 10,
    });
  }
  for (const gap of missing) add(gap.points);

  return { score: Math.max(0, 100 - penalty), conflicts, missing };
}

/** The wardrobe garment of those categories that leaves the best score. */
function bestAddition(
  look: GarmentTraits[],
  wardrobe: GarmentTraits[],
  categories: string[],
  weather?: DayWeather | null,
  bonus: (garment: GarmentTraits) => number = () => 0,
): GarmentTraits | null {
  const used = new Set(look.map((g) => g.id));
  let best: GarmentTraits | null = null;
  let bestScore = -Infinity;
  for (const garment of wardrobe) {
    if (used.has(garment.id) || !categories.includes(garment.categoryName)) continue;
    const score = analyse([...look, garment], weather).score + bonus(garment);
    if (score > bestScore) {
      best = garment;
      bestScore = score;
    }
  }
  return best;
}

function verdictFor(garments: GarmentTraits[], conflicts: string[]): string {
  if (conflicts.length > 0) return 'Funciona a medias: revisa los avisos.';
  const colors = [...new Set(garments.map((g) => g.colorName))];
  if (colors.every((name) => NEUTRALS.has(name))) {
    return 'Paleta neutra: combina con todo y no cansa.';
  }
  const [accent, ...others] = colors.filter((name) => !NEUTRALS.has(name));
  return accent && others.length === 0
    ? `${colorLabel(accent)} como único color vivo: el look queda equilibrado.`
    : 'Los colores se llevan bien entre sí.';
}

/** Rates a look and proposes what to add from the user's own wardrobe. */
export function reviewOutfit(
  look: GarmentTraits[],
  wardrobe: GarmentTraits[],
  weather?: DayWeather | null,
): OutfitReview {
  const { score, conflicts, missing } = analyse(look, weather);
  return {
    score,
    conflicts,
    verdict: verdictFor(look, conflicts),
    suggestions: missing.map(({ categories, text }) => {
      const garment = bestAddition(look, wardrobe, categories, weather);
      return {
        text: garment ? `${text}: prueba con «${garment.name}».` : `${text}.`,
        garmentId: garment?.id ?? null,
      };
    }),
  };
}

export type StylistContext = {
  weather?: DayWeather | null;
  /** The user's style tags (free text, Spanish or English). */
  preferredStyles?: string[];
  /** YYYY-MM-DD; rotates between equally good looks so they vary day to day. */
  date: string;
  /** Extra preference per garment (e.g. already in the suitcase). */
  bonus?: (garment: GarmentTraits) => number;
};

const DAY_MS = 86_400_000;
const CANDIDATES = 60; // per category: keeps the pairing cheap in huge wardrobes
const CLOSE_ENOUGH = 2; // points under the best look that still enter the rotation

/** Builds the best wearable look (≥ top+bottom or a dress), or null if the
 *  wardrobe can't make one. Returned in dressing order, best first. */
export function suggestOutfit(
  wardrobe: GarmentTraits[],
  context: StylistContext,
): GarmentTraits[] | null {
  const { weather } = context;
  const preferred = new Set((context.preferredStyles ?? []).map((tag) => tag.trim().toLowerCase()));
  const today = Date.parse(`${context.date}T12:00:00Z`);

  const bonus = (garment: GarmentTraits): number => {
    const idleDays = (today - Date.parse(garment.idleSince)) / DAY_MS;
    return (
      (garment.isFavorite ? 2 : 0) +
      // Worn in the last two days: rest it. Unused for two months: rescue it.
      (idleDays >= 0 && idleDays < 2 ? -4 : idleDays > 60 ? 2 : 0) +
      (garment.styles.some(
        (style) => preferred.has(style) || preferred.has(styleLabel(style).toLowerCase()),
      )
        ? 3
        : 0) +
      (context.bonus?.(garment) ?? 0)
    );
  };
  const ranked = (category: string) =>
    wardrobe
      .filter((g) => g.categoryName === category)
      .sort((a, b) => bonus(b) - bonus(a) || a.id.localeCompare(b.id))
      .slice(0, CANDIDATES);

  const bottoms = ranked('Bottoms');
  const bases = [
    ...ranked('Dresses').map((dress) => [dress]),
    ...ranked('Tops').flatMap((top) => bottoms.map((bottom) => [top, bottom])),
  ];
  const total = (look: GarmentTraits[]) =>
    analyse(look, weather).score + look.reduce((sum, g) => sum + bonus(g), 0);

  const looks = bases
    .map((look) => ({ look, points: total(look) }))
    .sort((a, b) => b.points - a.points)
    .slice(0, 12)
    .map(({ look }) => {
      const extras = needsLayer(weather) ? ['Outerwear', 'Footwear'] : ['Footwear'];
      for (const category of extras) {
        const extra = bestAddition(look, wardrobe, [category], weather, bonus);
        if (extra) look = [...look, extra];
      }
      return { look, points: total(look) };
    })
    .sort((a, b) => b.points - a.points);
  const [best] = looks;
  if (!best) return null;

  const close = looks.filter(({ points }) => best.points - points <= CLOSE_ENOUGH);
  const dayNumber = Number.isNaN(today) ? 0 : Math.floor(today / DAY_MS);
  return close[dayNumber % close.length]?.look ?? best.look;
}

/** One look per day, reusing what is already in the suitcase but never the same
 *  main garment two days in a row. Days no look can cover are left out. */
export function planTripOutfits(
  wardrobe: GarmentTraits[],
  days: { date: string; weather: DayWeather | null }[],
  preferredStyles: string[] = [],
): TripPlan {
  const packed = new Set<string>();
  let yesterday = new Set<string>();
  const planned: TripPlanDay[] = [];

  for (const { date, weather } of days) {
    const look = suggestOutfit(wardrobe, {
      date,
      weather,
      preferredStyles,
      bonus: (g) => {
        const main = g.categoryName === 'Tops' || g.categoryName === 'Dresses';
        return (packed.has(g.id) ? 5 : 0) - (main && yesterday.has(g.id) ? 25 : 0);
      },
    });
    if (!look) continue;
    look.forEach((g) => packed.add(g.id));
    yesterday = new Set(look.map((g) => g.id));
    planned.push({
      date,
      garments: look.map(({ id, categoryName }) => ({ id, categoryName })),
      score: analyse(look, weather).score,
      note: dayNote(look, weather),
    });
  }
  return { days: planned, packing: [...packed] };
}

function dayNote(look: GarmentTraits[], weather: DayWeather | null): string | null {
  const gap = missingForWeather(look, weather);
  if (gap) return `${gap} No tienes ningún abrigo en el armario.`;
  if (isRainy(weather?.condition ?? null)) return 'Con una capa por la lluvia.';
  if (weather?.tempC != null && weather.tempC < COLD_C) return 'Con una capa para el frío.';
  if (weather?.tempC != null && weather.tempC >= HOT_C) return 'Ligero, para el calor.';
  return null;
}

/** "Look incompleto": why a look doesn't cover the day's weather, or null. */
export function missingForWeather(
  look: Pick<GarmentTraits, 'categoryName'>[],
  weather: DayWeather | null,
): string | null {
  if (!needsLayer(weather) || look.some((g) => g.categoryName === 'Outerwear')) return null;
  return isRainy(weather?.condition ?? null)
    ? 'Falta una capa para la lluvia.'
    : 'Falta una capa para el frío.';
}

/** Packing insight: the days need a layer the suitcase lacks → which one to add. */
export function packingInsight(
  wardrobe: GarmentTraits[],
  packedIds: Set<string>,
  days: { label: string; weather: DayWeather | null }[],
): StylistSuggestion | null {
  const packed = wardrobe.filter((g) => packedIds.has(g.id));
  const day = days.find(({ weather }) => missingForWeather(packed, weather) !== null);
  if (!day) return null;
  const layer = bestAddition(packed, wardrobe, ['Outerwear'], day.weather);
  const reason = isRainy(day.weather?.condition ?? null) ? 'Se espera lluvia' : 'Hará frío';
  return {
    text: layer
      ? `${reason} el ${day.label}. Añade «${layer.name}» a la maleta.`
      : `${reason} el ${day.label} y no llevas ningún abrigo.`,
    garmentId: layer?.id ?? null,
  };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Observations about the whole wardrobe for the profile ("Tu armario te cuenta"). */
export function wardrobeWhispers(wardrobe: GarmentTraits[], now: Date = new Date()): string[] {
  if (wardrobe.length < 5) return [];
  const whispers: string[] = [];
  const share = (n: number) => Math.round((n / wardrobe.length) * 100);

  const byColor = new Map<string, number>();
  for (const g of wardrobe) byColor.set(g.colorName, (byColor.get(g.colorName) ?? 0) + 1);
  const [color, times] = [...byColor].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  if (share(times) >= 30) {
    whispers.push(
      `El ${share(times)} % de tu armario es de color ${colorLabel(color).toLowerCase()}.`,
    );
  }

  const tops = count(wardrobe, 'Tops');
  const bottoms = count(wardrobe, 'Bottoms');
  if (bottoms > 0 && tops >= bottoms * 4) {
    whispers.push(
      `Tienes ${plural(tops, 'parte de arriba', 'partes de arriba')} y ${plural(bottoms, 'parte de abajo', 'partes de abajo')}: otra parte de abajo daría más juego que otra camiseta.`,
    );
  }
  for (const category of ['Footwear', 'Outerwear']) {
    if (count(wardrobe, category) === 0) {
      whispers.push(`No has añadido nada en ${categoryLabel(category).toLowerCase()} todavía.`);
    }
  }
  const idle = wardrobe.filter((g) => now.getTime() - Date.parse(g.idleSince) > 60 * DAY_MS).length;
  if (idle > 0) {
    whispers.push(
      `${plural(idle, 'prenda lleva', 'prendas llevan')} más de 60 días sin salir del armario.`,
    );
  }
  return whispers;
}

/** Collections the wardrobe could have, largest first (≥ 4 garments). */
export function suggestCollections(
  wardrobe: GarmentTraits[],
  existingNames: string[],
): { name: string; garmentIds: string[] }[] {
  const rules: [string, (g: GarmentTraits) => boolean][] = [
    ['Esenciales', (g) => NEUTRALS.has(g.colorName) && !isPatterned(g)],
    ['Para trabajar', (g) => g.styles.some((s) => FORMAL.has(s))],
    ['Verano', (g) => g.season === 'summer'],
    ['Invierno', (g) => g.season === 'winter'],
    ['Deporte', (g) => g.styles.includes('sporty')],
  ];
  const taken = new Set(existingNames.map((name) => name.trim().toLowerCase()));
  return rules
    .filter(([name]) => !taken.has(name.toLowerCase()))
    .map(([name, rule]) => ({ name, garmentIds: wardrobe.filter(rule).map((g) => g.id) }))
    .filter(({ garmentIds }) => garmentIds.length >= 4 && garmentIds.length < wardrobe.length)
    .sort((a, b) => b.garmentIds.length - a.garmentIds.length);
}
