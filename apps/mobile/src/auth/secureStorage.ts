import type { AuthStorage } from '@woven/api';
import * as SecureStore from 'expo-secure-store';

// SecureStore holds ~2048 bytes per value and a session can be longer, so it is split:
// `key` holds "#<parts>" and `key.0`, `key.1`… the pieces.
const PART_SIZE = 1800;

const partCount = (head: string | null) => (head?.startsWith('#') ? Number(head.slice(1)) : 0);
const partKeys = (key: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${key}.${i}`);

/** Session persistence backed by the device keychain/keystore. */
export const secureStorage: AuthStorage = {
  getItem: async (key) => {
    const head = await SecureStore.getItemAsync(key);
    const count = partCount(head);
    if (count === 0) return head; // nothing, or a session saved before splitting
    const parts = await Promise.all(
      partKeys(key, count).map((part) => SecureStore.getItemAsync(part)),
    );
    return parts.some((part) => part === null) ? null : parts.join('');
  },
  setItem: async (key, value) => {
    const previous = partCount(await SecureStore.getItemAsync(key));
    // The value is JSON: escaped to ASCII, one character is one byte.
    const ascii = value.replace(
      /[^\x20-\x7e]/g,
      (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
    );
    const count = Math.ceil(ascii.length / PART_SIZE);
    for (const [i, part] of partKeys(key, count).entries()) {
      await SecureStore.setItemAsync(part, ascii.slice(i * PART_SIZE, (i + 1) * PART_SIZE));
    }
    await SecureStore.setItemAsync(key, `#${count}`);
    await Promise.all(
      partKeys(key, previous)
        .slice(count)
        .map((part) => SecureStore.deleteItemAsync(part)),
    );
  },
  removeItem: async (key) => {
    const count = partCount(await SecureStore.getItemAsync(key));
    await SecureStore.deleteItemAsync(key);
    await Promise.all(partKeys(key, count).map((part) => SecureStore.deleteItemAsync(part)));
  },
};
