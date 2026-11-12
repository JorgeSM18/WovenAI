import NetInfo from '@react-native-community/netinfo';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys, setGarmentImage, uploadImage, useSupabaseClient } from '@woven/data';
import { usePendingUploads } from '@woven/store';
import { useEffect, useRef } from 'react';

import { readImageBytes } from '../features/capture/readImageBytes';
import { useAuth } from './AuthProvider';

/**
 * Drains the offline upload queue (T-0405): when connectivity returns, uploads
 * each deferred image and links it to its garment. Renders nothing. Failures
 * keep the item queued for the next attempt.
 */
export function UploadQueueDrain() {
  const client = useSupabaseClient();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const draining = useRef(false);

  useEffect(() => {
    const drain = async () => {
      if (draining.current || !userId) return;
      if (usePendingUploads.getState().items.length === 0) return;
      draining.current = true;
      try {
        for (const item of usePendingUploads.getState().items) {
          try {
            const bytes = await readImageBytes(item.uri);
            const uploaded = await uploadImage(client, {
              userId,
              bytes,
              type: item.type,
              mime: item.mime,
              width: item.width,
              height: item.height,
            });
            await setGarmentImage(client, item.garmentId, uploaded.id);
            // Now that the original exists, its cutout is pending (usePendingCutouts).
            void queryClient.invalidateQueries({ queryKey: queryKeys.pendingCutouts(userId) });
            usePendingUploads.getState().remove(item.id);
          } catch {
            break; // still offline / failed — retry on the next reconnect
          }
        }
      } finally {
        draining.current = false;
      }
    };

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected) void drain();
    });
    void drain();
    return () => unsubscribe();
  }, [client, queryClient, userId]);

  return null;
}
