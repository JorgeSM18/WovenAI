import { createJSONStorage, type StateStorage } from 'zustand/middleware';

import { usePhotoQueue } from './photoQueue';
import { useStudioDraft } from './studioDraft';

/** Restores what the user left halfway (studio draft and, where the photos' files
 *  outlive the session, the photos to review) and keeps it saved in the platform's
 *  storage. Call once at startup. Damaged data reads as empty. */
export async function persistStores(
  storage: StateStorage,
  { photos }: { photos: boolean },
): Promise<void> {
  const json = () => createJSONStorage(() => storage);
  useStudioDraft.persist.setOptions({ storage: json() });
  if (photos) usePhotoQueue.persist.setOptions({ storage: json() });
  await Promise.all([
    useStudioDraft.persist.rehydrate(),
    photos ? usePhotoQueue.persist.rehydrate() : undefined,
  ]);
}
