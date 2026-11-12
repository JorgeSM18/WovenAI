import { describe, expect, it } from 'vitest';

import type { WovenClient } from '@woven/api';

import { signedThumbnailsByGarment } from './thumbnails';

type GarmentRow = {
  id: string;
  original_image_id: string | null;
  processed_image_id: string | null;
};

/** Fake client: `garments` and `assets` rows, and the storage keys that exist. */
function makeClient(garments: GarmentRow[], assets: Record<string, string>, existing: string[]) {
  const rows = (table: string) =>
    table === 'garment'
      ? garments
      : Object.entries(assets).map(([id, storage_path]) => ({ id, storage_path }));
  const from = (table: string) => ({
    select: () => ({ in: () => Promise.resolve({ data: rows(table), error: null }) }),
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

const assets = { orig: 'images/u1/original/a.jpg', cut: 'images/u1/processed/orig.png' };

describe('signedThumbnailsByGarment', () => {
  it('prefers the cutout over the original photo', async () => {
    const client = makeClient(
      [{ id: 'g1', original_image_id: 'orig', processed_image_id: 'cut' }],
      assets,
      ['u1/original/a.jpg', 'u1/processed/orig.png'],
    );
    const urls = await signedThumbnailsByGarment(client, ['g1']);
    expect(urls.get('g1')).toBe('https://signed/u1/processed/orig.png');
  });

  it('uses the original while the garment has no cutout', async () => {
    const client = makeClient(
      [{ id: 'g1', original_image_id: 'orig', processed_image_id: null }],
      assets,
      ['u1/original/a.jpg'],
    );
    const urls = await signedThumbnailsByGarment(client, ['g1']);
    expect(urls.get('g1')).toBe('https://signed/u1/original/a.jpg');
  });

  it('falls back to the original when the cutout file is missing', async () => {
    const client = makeClient(
      [{ id: 'g1', original_image_id: 'orig', processed_image_id: 'cut' }],
      assets,
      ['u1/original/a.jpg'],
    );
    const urls = await signedThumbnailsByGarment(client, ['g1']);
    expect(urls.get('g1')).toBe('https://signed/u1/original/a.jpg');
  });

  it('returns no entry for a garment without images', async () => {
    const client = makeClient(
      [{ id: 'g1', original_image_id: null, processed_image_id: null }],
      assets,
      [],
    );
    expect((await signedThumbnailsByGarment(client, ['g1'])).size).toBe(0);
  });
});
