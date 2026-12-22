import { useOrphanCleanup, usePendingImageWork } from '@woven/data';

import { useUserId } from './useUserId';

/** Keeps every garment's cutout up to date and removes images nothing uses (T-0902).
 *  Renders nothing. */
export function BackgroundRemovalDrain() {
  const userId = useUserId();
  usePendingImageWork(userId);
  useOrphanCleanup(userId);
  return null;
}
