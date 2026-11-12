import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { WovenClient } from '@woven/api';

import { processPendingCutouts } from './usePendingCutouts';

vi.mock('@woven/api', () => ({ removeBackground: vi.fn() }));
import { removeBackground } from '@woven/api';

const removeBackgroundMock = vi.mocked(removeBackground);

/** Fake client recording `garment.update(...).eq('id', …)` calls. */
function makeClient() {
  const links: Array<{ garmentId: string; processedId: unknown }> = [];
  const from = vi.fn(() => ({
    update: (patch: { processed_image_id: unknown }) => ({
      eq: (_column: string, garmentId: string) => {
        links.push({ garmentId, processedId: patch.processed_image_id });
        return Promise.resolve({ error: null });
      },
    }),
  }));
  return { client: { from } as unknown as WovenClient, links };
}

const items = [
  { garmentId: 'g1', imageId: 'img1' },
  { garmentId: 'g2', imageId: 'img2' },
  { garmentId: 'g3', imageId: 'img3' },
];

beforeEach(() => {
  removeBackgroundMock.mockReset();
});

describe('processPendingCutouts', () => {
  it('links each cutout to its garment, in order', async () => {
    removeBackgroundMock.mockImplementation((_client, imageId) =>
      Promise.resolve(`cut-${imageId}`),
    );
    const { client, links } = makeClient();

    await expect(processPendingCutouts(client, items)).resolves.toEqual({
      done: ['g1', 'g2', 'g3'],
      skipped: [],
    });
    expect(links).toEqual([
      { garmentId: 'g1', processedId: 'cut-img1' },
      { garmentId: 'g2', processedId: 'cut-img2' },
      { garmentId: 'g3', processedId: 'cut-img3' },
    ]);
  });

  it('stops at a service failure so a down rembg is not hammered', async () => {
    removeBackgroundMock
      .mockResolvedValueOnce('cut-1')
      .mockRejectedValueOnce(new Error('remove-background: rembg_unreachable'));
    const { client, links } = makeClient();

    await expect(processPendingCutouts(client, items)).resolves.toEqual({
      done: ['g1'],
      skipped: [],
    });
    expect(removeBackgroundMock).toHaveBeenCalledTimes(2);
    expect(links).toHaveLength(1);
  });

  it('skips a garment whose own image cannot be cut out and keeps going', async () => {
    removeBackgroundMock
      .mockRejectedValueOnce(new Error('remove-background: image_not_found'))
      .mockResolvedValueOnce('cut-2')
      .mockRejectedValueOnce(new Error('remove-background: empty_cutout'));
    const { client } = makeClient();

    await expect(processPendingCutouts(client, items)).resolves.toEqual({
      done: ['g2'],
      skipped: ['g1', 'g3'],
    });
  });
});
