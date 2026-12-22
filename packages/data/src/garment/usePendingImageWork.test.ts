import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { WovenClient } from '@woven/api';

import { processPendingImages } from './usePendingImageWork';
import { linkCutout } from './garmentRepository';

vi.mock('@woven/api', () => ({ removeBackground: vi.fn(), embedGarment: vi.fn() }));
vi.mock('./garmentRepository', () => ({ linkCutout: vi.fn() }));
import { embedGarment, removeBackground } from '@woven/api';

const cut = vi.mocked(removeBackground);
const embed = vi.mocked(embedGarment);
const link = vi.mocked(linkCutout);
const client = {} as unknown as WovenClient;

const work = (n: number, imageId: string | null = `img${n}`) => ({
  garmentId: `g${n}`,
  imageId,
  staleImageId: null,
});
const items = [work(1), work(2), work(3)];

beforeEach(() => {
  cut.mockReset().mockImplementation((_client, imageId) => Promise.resolve(`cut-${imageId}`));
  embed.mockReset().mockResolvedValue(undefined);
  link.mockReset().mockResolvedValue(undefined);
});

describe('processPendingImages', () => {
  it('links and indexes each garment, in order', async () => {
    await expect(processPendingImages(client, items)).resolves.toEqual({
      done: ['g1', 'g2', 'g3'],
      skipped: [],
    });
    expect(link.mock.calls.map(([, item, id]) => [item.garmentId, id])).toEqual([
      ['g1', 'cut-img1'],
      ['g2', 'cut-img2'],
      ['g3', 'cut-img3'],
    ]);
    expect(embed).toHaveBeenCalledTimes(3);
  });

  it('only indexes a garment that already has its cutout', async () => {
    await processPendingImages(client, [work(1, null)]);
    expect(cut).not.toHaveBeenCalled();
    expect(embed).toHaveBeenCalledWith(client, 'g1');
  });

  it('stops at a service failure so a service that is down is not hammered', async () => {
    cut
      .mockResolvedValueOnce('cut-1')
      .mockRejectedValueOnce(new Error('remove-background: vision_unreachable'));
    await expect(processPendingImages(client, items)).resolves.toEqual({
      done: ['g1'],
      skipped: [],
    });
    expect(cut).toHaveBeenCalledTimes(2);
  });

  it('skips a garment whose own image cannot be cut out and keeps going', async () => {
    cut
      .mockRejectedValueOnce(new Error('remove-background: image_not_found'))
      .mockResolvedValueOnce('cut-2')
      .mockRejectedValueOnce(new Error('remove-background: empty_cutout'));
    await expect(processPendingImages(client, items)).resolves.toEqual({
      done: ['g2'],
      skipped: ['g1', 'g3'],
    });
  });
});
