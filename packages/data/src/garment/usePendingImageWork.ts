import { embedGarment, removeBackground, type WovenClient } from '@woven/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';

import { deleteOrphanImages } from '../image/imageAssetRepository';
import { queryKeys } from '../queryKeys';
import { useSupabaseClient } from '../supabaseContext';
import { linkCutout, listPendingImageWork, type PendingImageWork } from './garmentRepository';

/** Failures of one image, not of the service: its file or row is gone, or the
 *  model found no garment in it. Retrying them right away is pointless. */
const ITEM_ERRORS = ['image_not_found', 'garment_not_found', 'download_failed', 'empty_cutout'];

/** Produces, in order, each garment's cutout and its search embedding. Skips a
 *  garment whose own image can't be processed; stops at any other failure
 *  (service down / offline — the rest would fail too). */
export async function processPendingImages(
  client: WovenClient,
  items: PendingImageWork[],
  onDone: (garmentId: string) => void = () => undefined,
): Promise<{ done: string[]; skipped: string[] }> {
  const done: string[] = [];
  const skipped: string[] = [];
  for (const { garmentId, imageId, staleImageId } of items) {
    try {
      if (imageId) {
        const processedId = await removeBackground(client, imageId);
        await linkCutout(client, { garmentId, imageId, staleImageId }, processedId);
      }
      await embedGarment(client, garmentId);
      done.push(garmentId);
      onDone(garmentId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (!ITEM_ERRORS.some((code) => message.endsWith(code))) break;
      skipped.push(garmentId);
    }
  }
  return { done, skipped };
}

// Garments that can't be processed are tried once per session, not on every fetch.
const skipped = new Set<string>();

/** Tries again, right now, the garments whose image couldn't be processed. */
export function useRetryImageWork(userId: string): () => void {
  const queryClient = useQueryClient();
  return useCallback(() => {
    skipped.clear();
    void queryClient.refetchQueries({ queryKey: queryKeys.pendingImageWork(userId) });
  }, [queryClient, userId]);
}

/**
 * Keeps every garment's cutout and embedding up to date (T-0902): whenever the
 * pending list is (re)fetched — app start, a new garment, window focus, reconnect
 * — it processes it one by one. A failure never blocks the user: the garment
 * keeps showing its original photo and is retried on a later fetch. Mount once
 * per app (`useRetryImageWork` retries by hand).
 */
export function usePendingImageWork(userId: string): void {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  const running = useRef(false);
  const { data, dataUpdatedAt } = useQuery({
    queryKey: queryKeys.pendingImageWork(userId),
    queryFn: () => listPendingImageWork(client),
    enabled: userId.length > 0,
    // Bounds the retries against a service that is down (focus refetches).
    staleTime: 5 * 60 * 1000,
  });

  // Also keyed on dataUpdatedAt: an unchanged list must still be retried.
  useEffect(() => {
    const items = (data ?? []).filter((item) => !skipped.has(item.garmentId));
    if (items.length === 0 || running.current) return;
    running.current = true;
    // Show each garment as soon as it is ready: a batch can take minutes.
    void processPendingImages(client, items, (id) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.garment(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.garments(userId) });
    })
      .then((result) => {
        for (const id of result.skipped) skipped.add(id);
        // Continues with the next batch, unless nothing moved.
        if (result.done.length > 0) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.pendingImageWork(userId) });
        }
      })
      .finally(() => {
        running.current = false;
      });
  }, [client, queryClient, userId, data, dataUpdatedAt]);
}

/** Once per session, removes the user's images nothing uses any more (a draft closed
 *  halfway, a clean-up that failed offline). Best effort. */
export function useOrphanCleanup(userId: string): void {
  const client = useSupabaseClient();
  useEffect(() => {
    if (!userId) return;
    deleteOrphanImages(client).catch((err: unknown) => {
      console.error('[images] orphan clean-up failed', err);
    });
  }, [client, userId]);
}
