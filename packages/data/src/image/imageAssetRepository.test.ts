import { describe, expect, it, vi } from 'vitest';

import type { WovenClient } from '@woven/api';

import { deleteImageAssets } from './imageAssetRepository';

/** Fake client that records the order of storage/table operations. */
function makeClient(paths: string[], removeError: Error | null = null) {
  const calls: string[] = [];
  const remove = vi.fn((keys: string[]) => {
    calls.push(`remove:${keys.join(',')}`);
    return Promise.resolve({ error: removeError });
  });
  const from = vi.fn(() => ({
    select: () => ({
      in: () =>
        Promise.resolve({
          data: paths.map((storage_path) => ({ storage_path, thumb_path: null })),
          error: null,
        }),
    }),
    delete: () => ({
      in: (_column: string, ids: string[]) => {
        calls.push(`delete:${ids.join(',')}`);
        return Promise.resolve({ error: null });
      },
    }),
  }));
  const client = { from, storage: { from: () => ({ remove }) } } as unknown as WovenClient;
  return { client, calls, from };
}

describe('deleteImageAssets', () => {
  it('removes the files, then the rows', async () => {
    const { client, calls } = makeClient(['images/u1/original/a.jpg', 'images/u1/processed/a.png']);

    await deleteImageAssets(client, ['img1', 'img2']);

    expect(calls).toEqual(['remove:u1/original/a.jpg,u1/processed/a.png', 'delete:img1,img2']);
  });

  it('keeps the rows when the files could not be removed', async () => {
    const { client, calls } = makeClient(['images/u1/original/a.jpg'], new Error('storage down'));

    await expect(deleteImageAssets(client, ['img1'])).rejects.toThrow('storage down');
    expect(calls).toEqual(['remove:u1/original/a.jpg']);
  });

  it('does nothing without ids', async () => {
    const { client, from } = makeClient([]);
    await deleteImageAssets(client, []);
    expect(from).not.toHaveBeenCalled();
  });
});
