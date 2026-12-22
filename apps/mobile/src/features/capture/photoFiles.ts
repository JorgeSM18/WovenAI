import { fitWithin } from '@woven/core';
import type { DraftPhoto } from '@woven/data';
import type { QueuedPhoto } from '@woven/store';
import { decode } from 'base64-arraybuffer';
import {
  deleteAsync,
  documentDirectory,
  EncodingType,
  makeDirectoryAsync,
  moveAsync,
  readAsStringAsync,
} from 'expo-file-system/legacy';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

// The cache can be emptied by the system: photos waiting for review live here.
const FOLDER = `${documentDirectory}photos/`;

type SourcePhoto = { uri: string; width: number; height: number };

/**
 * Prepares a photo for upload (§10.2): resizes the long edge to ≤2048px and recompresses
 * to JPEG. Re-encoding drops the original EXIF, geolocation included.
 */
async function preparePhoto({ uri, width, height }: SourcePhoto) {
  const target = fitWithin(width, height);
  const { uri: prepared, ...size } = await manipulateAsync(
    uri,
    target.width === width ? [] : [{ resize: target }],
    { compress: 0.85, format: SaveFormat.JPEG },
  );
  return { uri: prepared, mime: 'image/jpeg' as const, width: size.width, height: size.height };
}

/** Prepares the photos and keeps them on the device until they're reviewed. One that
 *  fails doesn't stop the rest. */
export async function storePhotos(
  userId: string,
  sources: SourcePhoto[],
): Promise<{ photos: QueuedPhoto[]; failed: number }> {
  await makeDirectoryAsync(FOLDER, { intermediates: true }).catch(() => undefined); // exists
  const photos: QueuedPhoto[] = [];
  for (const source of sources) {
    try {
      const prepared = await preparePhoto(source);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const uri = `${FOLDER}${id}.jpg`;
      await moveAsync({ from: prepared.uri, to: uri });
      photos.push({ ...prepared, id, userId, uri });
    } catch (err) {
      console.error('[capture] photo not stored', err);
    }
  }
  return { photos, failed: sources.length - photos.length };
}

/** iOS moves the app's folder on each update: only the file name can be trusted. */
export const photoUri = (uri: string) => `${FOLDER}${uri.split('/').pop() ?? ''}`;

export function deletePhotoFile(uri: string): void {
  deleteAsync(photoUri(uri), { idempotent: true }).catch(() => undefined);
}

/** Reads a local image. RN's `fetch(uri).arrayBuffer()` returns empty bytes for
 *  `file://` URIs, so it goes through base64. */
export async function readImageBytes(uri: string): Promise<ArrayBuffer> {
  return decode(await readAsStringAsync(uri, { encoding: EncodingType.Base64 }));
}

/** A queued photo as the upload hooks expect it. */
export const toDraftPhoto = ({ uri, mime, width, height }: QueuedPhoto): DraftPhoto => ({
  mime,
  width,
  height,
  readBytes: () => readImageBytes(photoUri(uri)),
});

/** A photo just picked, ready to upload without going through the queue. */
export async function readyToUpload(source: SourcePhoto) {
  const { uri, ...meta } = await preparePhoto(source);
  return { ...meta, bytes: await readImageBytes(uri) };
}
