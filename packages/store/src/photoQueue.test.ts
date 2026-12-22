import { beforeEach, describe, expect, it } from 'vitest';

import { persistStores } from './persistStores';
import { usePhotoQueue, type QueuedPhoto } from './photoQueue';
import { useStudioDraft } from './studioDraft';

const AT = { posX: 10, posY: 20, scale: 1 };
const photo = (id: string): QueuedPhoto => ({
  id,
  userId: 'u1',
  uri: `file://${id}.jpg`,
  mime: 'image/jpeg',
  width: 100,
  height: 100,
});

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    storage: {
      getItem: (key: string) => Promise.resolve(data.get(key) ?? null),
      setItem: (key: string, value: string) => Promise.resolve(void data.set(key, value)),
      removeItem: (key: string) => Promise.resolve(void data.delete(key)),
    },
  };
}

beforeEach(() => {
  usePhotoQueue.setState({ items: [] });
  useStudioDraft.getState().reset();
});

describe('usePhotoQueue', () => {
  it('keeps the photos in order until each one is removed', () => {
    usePhotoQueue.getState().add([photo('a'), photo('b')]);
    usePhotoQueue.getState().add([photo('c')]);
    usePhotoQueue.getState().remove('b');
    expect(usePhotoQueue.getState().items.map((item) => item.id)).toEqual(['a', 'c']);
  });
});

describe('persistStores', () => {
  it('restores the pending photos and the studio draft after a restart', async () => {
    const { data, storage } = fakeStorage();
    await persistStores(storage, { photos: true });
    usePhotoQueue.getState().add([photo('a')]);
    useStudioDraft.getState().addItem('g1', AT);
    const saved = Object.fromEntries(data);

    // "Restart": empty stores, same storage.
    usePhotoQueue.setState({ items: [] });
    useStudioDraft.getState().reset();
    await persistStores(fakeStorage(saved).storage, { photos: true });
    expect(usePhotoQueue.getState().items).toEqual([photo('a')]);
    expect(useStudioDraft.getState().items.map((item) => item.garmentId)).toEqual(['g1']);
  });

  it('starts empty if what was stored is damaged', async () => {
    const { storage } = fakeStorage({ 'woven-photo-queue': '{not json', 'woven-studio': '[]' });
    await persistStores(storage, { photos: true });
    expect(usePhotoQueue.getState().items).toEqual([]);
    expect(useStudioDraft.getState().items).toEqual([]);
  });
});
