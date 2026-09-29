import { fitWithin } from '@woven/core';

export type PickedImage = {
  bytes: ArrayBuffer;
  mime: 'image/jpeg';
  width: number;
  height: number;
};

/** Opens the browser's file picker for a single image; resolves null if the
 *  user cancels. */
function chooseFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    // Formats every browser can decode on a canvas (HEIC, e.g., can't in Chrome).
    input.accept = 'image/jpeg,image/png,image/webp';
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}

/**
 * Picks an image and prepares it for upload like mobile does (§10.2): honours
 * the EXIF orientation, resizes the long edge to ≤2048px and re-encodes to JPEG
 * ~0.8 through a canvas — re-encoding drops all EXIF metadata (geolocation).
 */
export async function pickImageForUpload(): Promise<PickedImage | null> {
  const file = await chooseFile();
  if (!file) return null;

  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('Formato de imagen no compatible (usa JPG, PNG o WebP)');
  });
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D no disponible');
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.8),
  );
  if (!blob) throw new Error('No se pudo procesar la imagen');
  return { bytes: await blob.arrayBuffer(), mime: 'image/jpeg', width, height };
}
