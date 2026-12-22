import type { Season } from './reference';

/** Print of the fabric. Same values as the `garment.pattern` check (0017). */
export const PATTERNS = [
  { value: 'solid', label: 'Liso' },
  { value: 'striped', label: 'Rayas' },
  { value: 'checked', label: 'Cuadros' },
  { value: 'floral', label: 'Flores' },
  { value: 'graphic', label: 'Dibujo o texto' },
  { value: 'dotted', label: 'Lunares' },
  { value: 'animal', label: 'Animal' },
  { value: 'abstract', label: 'Estampado' },
] as const;
export type Pattern = (typeof PATTERNS)[number]['value'];

export const STYLES = [
  { value: 'casual', label: 'Casual' },
  { value: 'formal', label: 'Formal' },
  { value: 'elegant', label: 'Elegante' },
  { value: 'sporty', label: 'Deportivo' },
  { value: 'streetwear', label: 'Urbano' },
  { value: 'bohemian', label: 'Bohemio' },
] as const;
export type StyleTag = (typeof STYLES)[number]['value'];

export type Fabric = { id: string; name: string };

const FABRIC_LABELS: Record<string, string> = {
  Linen: 'Lino',
  Wool: 'Lana',
  Cashmere: 'Cachemir',
  Silk: 'Seda',
  Cotton: 'Algodón',
  Denim: 'Vaquero',
  Leather: 'Piel',
  Knit: 'Punto',
  Suede: 'Ante',
  Synthetic: 'Sintético',
  Fleece: 'Polar',
  Lace: 'Encaje',
  Straw: 'Paja',
};

export const fabricLabel = (name: string) => FABRIC_LABELS[name] ?? name;
export const patternLabel = (value: string) =>
  PATTERNS.find((option) => option.value === value)?.label ?? value;
export const styleLabel = (value: string) =>
  STYLES.find((option) => option.value === value)?.label ?? value;

export const toPattern = (value: string | null | undefined): Pattern | null =>
  PATTERNS.find((option) => option.value === value)?.value ?? null;

/** What the wardrobe rules (search, stylist, insights) know about a garment.
 *  Names are the stored English ones. */
export type GarmentTraits = {
  id: string;
  name: string;
  categoryName: string;
  colorName: string;
  season: Season | null;
  pattern: Pattern | null;
  materials: string[];
  styles: string[];
  isFavorite: boolean;
  /** Last use, or the day it was added if it was never worn (ISO). */
  idleSince: string;
};

/** Spanish noun of each item the classifier tells apart (services/rembg/app.py),
 *  with its gender/number to agree with the color. */
const ITEM_NOUNS: Record<string, [noun: string, agreement: 'm' | 'f' | 'mp' | 'fp']> = {
  't-shirt': ['Camiseta', 'f'],
  shirt: ['Camisa', 'f'],
  blouse: ['Blusa', 'f'],
  'polo shirt': ['Polo', 'm'],
  sweater: ['Jersey', 'm'],
  hoodie: ['Sudadera', 'f'],
  'tank top': ['Camiseta de tirantes', 'f'],
  'long sleeve top': ['Camiseta de manga larga', 'f'],
  'pair of trousers': ['Pantalón', 'm'],
  'pair of jeans': ['Vaqueros', 'mp'],
  'pair of shorts': ['Pantalón corto', 'm'],
  skirt: ['Falda', 'f'],
  'pair of leggings': ['Mallas', 'fp'],
  jacket: ['Chaqueta', 'f'],
  coat: ['Abrigo', 'm'],
  blazer: ['Americana', 'f'],
  parka: ['Parka', 'f'],
  'leather jacket': ['Chaqueta de piel', 'f'],
  raincoat: ['Chubasquero', 'm'],
  dress: ['Vestido', 'm'],
  jumpsuit: ['Mono', 'm'],
  'pair of shoes': ['Zapatos', 'mp'],
  'pair of sneakers': ['Zapatillas', 'fp'],
  'pair of boots': ['Botas', 'fp'],
  'pair of sandals': ['Sandalias', 'fp'],
  shoe: ['Zapato', 'm'],
  handbag: ['Bolso', 'm'],
  backpack: ['Mochila', 'f'],
  'tote bag': ['Bolsa de tela', 'f'],
  hat: ['Sombrero', 'm'],
  cap: ['Gorra', 'f'],
  scarf: ['Bufanda', 'f'],
  belt: ['Cinturón', 'm'],
  'pair of sunglasses': ['Gafas de sol', 'fp'],
  watch: ['Reloj', 'm'],
  necktie: ['Corbata', 'f'],
  'piece of jewelry': ['Joya', 'f'],
};

const PATTERN_SUFFIX: Partial<Record<Pattern, string>> = {
  striped: 'de rayas',
  checked: 'de cuadros',
  floral: 'de flores',
  dotted: 'de lunares',
};

/** Colors that agree in gender ("negro" → "negra"); the rest only add a plural. */
function agree(color: string, agreement: string): string {
  const [first = '', ...rest] = color.toLowerCase().split(' ');
  if (rest.length > 0) return color.toLowerCase(); // "azul marino" never changes
  const gendered =
    agreement.startsWith('f') && first.endsWith('o') ? `${first.slice(0, -1)}a` : first;
  if (!agreement.endsWith('p')) return gendered;
  return /[aeiou]$/.test(gendered) ? `${gendered}s` : `${gendered}es`;
}

/** "Camiseta blanca de rayas" from what the classifier saw; null if unknown. */
export function describeItem(
  item: string | null,
  spanishColor: string | null,
  pattern: Pattern | null,
): string | null {
  const known = item ? ITEM_NOUNS[item] : undefined;
  if (!known) return null;
  const [noun, agreement] = known;
  return [noun, spanishColor && agree(spanishColor, agreement), pattern && PATTERN_SUFFIX[pattern]]
    .filter(Boolean)
    .join(' ');
}
