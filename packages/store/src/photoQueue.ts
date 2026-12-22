import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { memoryStorage } from './memoryStorage';

/** A photo on the device waiting to become a garment. */
export type QueuedPhoto = {
  id: string;
  /** Whose photo it is: another account on the same device must not see it. */
  userId: string;
  uri: string;
  mime: 'image/jpeg';
  width: number;
  height: number;
};

type PhotoQueueState = {
  items: QueuedPhoto[];
  add: (photos: QueuedPhoto[]) => void;
  remove: (id: string) => void;
};

/**
 * Photos taken or picked, reviewed one by one (T-0409). A photo only leaves the queue
 * once its garment is saved or the user discards it, so neither closing the app nor
 * being offline loses it (T-0405). Kept in memory until the app provides its storage
 * with `persistStores`.
 */
export const usePhotoQueue = create<PhotoQueueState>()(
  persist(
    (set) => ({
      items: [],
      add: (photos) => set((state) => ({ items: [...state.items, ...photos] })),
      remove: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
    }),
    {
      name: 'woven-photo-queue',
      storage: createJSONStorage(() => memoryStorage),
      partialize: ({ items }) => ({ items }),
      skipHydration: true,
    },
  ),
);
