import { persistStores, usePhotoQueue, useStudioDraft } from '@woven/store';
import {
  deleteAsync,
  documentDirectory,
  readAsStringAsync,
  writeAsStringAsync,
} from 'expo-file-system/legacy';

import { deletePhotoFile } from '../features/capture/photoFiles';

const fileOf = (key: string) => `${documentDirectory}${key}.json`;

// One JSON file per store: SecureStore is too small and nothing here is secret.
// Writes are queued, so a slow older one can't overwrite a newer one.
let writing: Promise<void> = Promise.resolve();
const enqueue = (write: () => Promise<void>) => {
  writing = writing.then(write).catch((err: unknown) => {
    console.error('[storage] not saved', err);
  });
  return writing;
};

const fileStorage = {
  getItem: (key: string) => readAsStringAsync(fileOf(key)).catch(() => null), // not there yet
  setItem: (key: string, value: string) => enqueue(() => writeAsStringAsync(fileOf(key), value)),
  removeItem: (key: string) => enqueue(() => deleteAsync(fileOf(key), { idempotent: true })),
};

/** Restores the look in progress and the photos to review from the last session. */
export function restoreLocalStores(): void {
  void persistStores(fileStorage, { photos: true }).then(() => {
    // A photo's file goes with it: once it is a garment or it's discarded.
    usePhotoQueue.subscribe((state, previous) => {
      const left = new Set(state.items.map(({ id }) => id));
      previous.items.filter(({ id }) => !left.has(id)).forEach(({ uri }) => deletePhotoFile(uri));
    });
  });
}

/** Another account on this phone must not find the previous one's look. The photos to
 *  review stay: each belongs to its user and nobody else sees it. */
export const clearUserStores = () => useStudioDraft.getState().reset();
