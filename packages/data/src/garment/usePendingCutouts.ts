import { removeBackground, type WovenClient } from '@woven/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';

import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import { linkProcessedImage, listPendingCutouts, type PendingCutout } from './garmentRepository';

/** Failures of one image, not of the service: its file or row is gone, or the
 *  model found no garment in it. Retrying them right away is pointless. */
const ITEM_ERRORS = ['image_not_found', 'download_failed', 'empty_cutout'];

/** Removes the background of each pending garment, in order, and links the
 *  cutout. Skips a garment whose own image can't be cut out; stops at any other
 *  failure (rembg down / offline — the rest would fail too). */
export async function processPendingCutouts(
  client: WovenClient,
  items: PendingCutout[],
): Promise<{ done: string[]; skipped: string[] }> {
  const done: string[] = [];
  const skipped: string[] = [];
  for (const { garmentId, imageId } of items) {
    try {
      const processedId = await removeBackground(client, imageId);
      await linkProcessedImage(client, garmentId, processedId);
      done.push(garmentId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (!ITEM_ERRORS.some((code) => message.endsWith(code))) break;
      skipped.push(garmentId);
    }
  }
  return { done, skipped };
}

/**
 * Keeps every garment's cutout up to date (T-0902): whenever the list of
 * garments without a background-removed image is (re)fetched — app start, a new
 * garment, window focus, reconnect — it processes them one by one. A failure
 * never blocks the user: the garment keeps showing its original photo and is
 * retried on a later fetch. Mount once per app; returns a manual retry.
 */
export function usePendingCutouts(userId: string): () => void {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  const running = useRef(false);
  // Garments that can't be cut out are tried once per session, not on every fetch.
  const skipped = useRef(new Set<string>());
  const { data, dataUpdatedAt, refetch } = useQuery({
    queryKey: queryKeys.pendingCutouts(userId),
    queryFn: () => listPendingCutouts(client),
    enabled: userId.length > 0,
    // Bounds the retries against a rembg that is down (focus refetches).
    staleTime: 5 * 60 * 1000,
  });

  // Also keyed on dataUpdatedAt: an unchanged list must still be retried.
  useEffect(() => {
    const items = (data ?? []).filter((item) => !skipped.current.has(item.garmentId));
    if (items.length === 0 || running.current) return;
    running.current = true;
    void processPendingCutouts(client, items)
      .then((result) => {
        for (const id of result.skipped) skipped.current.add(id);
        if (result.done.length === 0) return;
        for (const id of result.done) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.garment(id) });
        }
        // Refresh the lists (thumbnails prefer the cutout) and the pending list
        // itself, which continues with the next batch.
        void queryClient.invalidateQueries({ queryKey: queryKeys.garments(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.forgottenGarments(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.pendingCutouts(userId) });
      })
      .finally(() => {
        running.current = false;
      });
  }, [client, queryClient, userId, data, dataUpdatedAt]);

  // `refetch` ignores `enabled`, so guard the signed-out case here.
  return useCallback(() => {
    if (userId) void refetch();
  }, [userId, refetch]);
}
