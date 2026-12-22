import { describe, expect, it } from 'vitest';

import type { WovenClient } from '@woven/api';

import { signedThumbnailsByGarment, type GarmentImages } from './thumbnails';

/** Fake client: garment rows and the storage keys that exist. */
function makeClient(garments: ({ id: string } & GarmentImages)[], existing: string[]) {
  const from = () => ({
    select: () => ({
      in: (_column: string, ids: string[]) => ({
        overrideTypes: () =>
          Promise.resolve({ data: garments.filter((g) => ids.includes(g.id)), error: null }),
      }),
    }),
  });
  const createSignedUrls = (keys: string[]) =>
    Promise.resolve({
      data: keys.map((path) =>
        existing.includes(path)
          ? { path, signedUrl: `https://signed/${path}`, error: null }
          : { path, signedUrl: null, error: 'Either the object does not exist…' },
      ),
      error: null,
    });
  return { from, storage: { from: () => ({ createSignedUrls }) } } as unknown as WovenClient;
}

const original = { storage_path: 'images/u1/original/a.jpg', thumb_path: null };
const processed = {
  storage_path: 'images/u1/processed/a.webp',
  thumb_path: 'images/u1/processed/a.thumb.webp',
};
const all = ['u1/original/a.jpg', 'u1/processed/a.webp', 'u1/processed/a.thumb.webp'];
const urlOf = async (images: GarmentImages, existing = all) =>
  (await signedThumbnailsByGarment(makeClient([{ id: 'g1', ...images }], existing), ['g1'])).get(
    'g1',
  );

describe('signedThumbnailsByGarment', () => {
  it('uses the small version of the cutout', async () => {
    expect(await urlOf({ show_original: false, original, processed })).toBe(
      'https://signed/u1/processed/a.thumb.webp',
    );
  });

  it('uses the photo when the user prefers it or there is no cutout', async () => {
    const photo = 'https://signed/u1/original/a.jpg';
    expect(await urlOf({ show_original: true, original, processed })).toBe(photo);
    expect(await urlOf({ show_original: false, original, processed: null })).toBe(photo);
  });

  it('falls back to whichever file exists', async () => {
    const images = { show_original: false, original, processed };
    expect(await urlOf(images, ['u1/processed/a.webp'])).toBe('https://signed/u1/processed/a.webp');
    expect(await urlOf(images, ['u1/original/a.jpg'])).toBe('https://signed/u1/original/a.jpg');
    expect(await urlOf(images, [])).toBeUndefined();
  });

  it('handles more garments than fit in one request', async () => {
    const garments = Array.from({ length: 450 }, (_, i) => ({
      id: `g${i}`,
      show_original: false,
      original,
      processed,
    }));
    const urls = await signedThumbnailsByGarment(
      makeClient(garments, all),
      garments.map((g) => g.id),
    );
    expect(urls.size).toBe(450);
  });
});
