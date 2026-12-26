import { useWindowDimensions } from 'react-native';

/** Side-by-side layouts and the top nav from this width (Tailwind's `md`).
 *  ponytail: fixed breakpoint; the tablet breakpoint is still an open decision (TAD §12). */
export const WIDE_MIN_WIDTH = 768;
/** AppLayout's centered column (`max-w-6xl`). */
const MAX_COLUMN = 1152;

/** Page margins, and the width in px they leave for the content (`margin-mobile` and `md`). */
export const PAGE = 'px-margin-mobile py-gutter md:px-md';
export function useContentWidth(): number {
  const { width } = useWindowDimensions();
  return Math.min(width, MAX_COLUMN) - (width >= WIDE_MIN_WIDTH ? 32 : 20) * 2;
}
