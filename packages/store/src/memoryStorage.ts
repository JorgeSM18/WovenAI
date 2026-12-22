import type { StateStorage } from 'zustand/middleware';

/** Saves nothing: the stores live in memory until the app calls `persistStores`. */
export const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};
