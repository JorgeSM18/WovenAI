import { fitWithin } from '@woven/core';
import type { DraftPhoto } from '@woven/data';
import type { QueuedPhoto } from '@woven/store';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_FILES = 50;

/** Opens the browser's file picker; resolves [] if the user cancels. */
function chooseFiles(multiple: boolean): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = multiple;
    // Formats every browser can decode on a canvas (HEIC, e.g., can't in Chrome).
    input.accept = 'image/jpeg,image/png,image/webp';
    input.addEventListener('change', () => resolve([...(input.files ?? [])]));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });
}

/**
 * Prepares a photo for upload like mobile does (§10.2): honours the EXIF orientation,
 * resizes the long edge to ≤2048px and re-encodes to JPEG through a canvas, which drops
 * all EXIF metadata (geolocation).
 */
async function preparePhoto(file: File): Promise<Omit<QueuedPhoto, 'id' | 'userId'>> {
  if (file.size > MAX_FILE_BYTES) throw new Error('pesa más de 20 MB');
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('no es una imagen JPG, PNG o WebP válida');
  });
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('el navegador no puede procesarla');
  // JPEG has no transparency: without this, transparent PNGs would turn black.
  context.fillStyle = 'white';
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.85),
  );
  if (!blob) throw new Error('el navegador no puede procesarla');
  return { uri: URL.createObjectURL(blob), mime: 'image/jpeg', width, height };
}

/** Lets the user pick photos and prepares them; one that fails doesn't stop the rest. */
export async function pickPhotos(
  userId: string,
  { multiple }: { multiple: boolean },
): Promise<{ photos: QueuedPhoto[]; errors: string[] }> {
  const files = await chooseFiles(multiple);
  const photos: QueuedPhoto[] = [];
  const errors: string[] = [];
  if (files.length > MAX_FILES) {
    errors.push(`Se han añadido las primeras ${MAX_FILES} fotos.`);
  }
  for (const file of files.slice(0, MAX_FILES)) {
    try {
      photos.push({ ...(await preparePhoto(file)), id: crypto.randomUUID(), userId });
    } catch (err) {
      errors.push(`«${file.name}» ${err instanceof Error ? err.message : 'no se pudo leer'}.`);
    }
  }
  return { photos, errors };
}

/** A queued photo as the upload hooks expect it. */
export const toDraftPhoto = ({ uri, mime, width, height }: QueuedPhoto): DraftPhoto => ({
  mime,
  width,
  height,
  readBytes: () => fetch(uri).then((response) => response.arrayBuffer()),
});
