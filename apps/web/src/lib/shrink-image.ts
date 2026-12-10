import { MEDIA_LIMITS } from '@adsapp/shared';

/**
 * Makes a big phone photo smaller before it is uploaded: at most
 * `MEDIA_LIMITS.CLIENT_MAX_SIDE` pixels on the longest side, upright, as a
 * JPEG (PNG stays PNG, for transparent logos). This only saves upload time
 * and mobile data; the server still checks, resizes and cleans every photo.
 * Returns the original file when it is already small, or when the browser
 * can't do it.
 */
export async function shrinkImage(file: File, maxSide: number = MEDIA_LIMITS.CLIENT_MAX_SIDE): Promise<File> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file; // the server will say what is wrong with it
  }
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    // Small enough already, and not worth re-encoding.
    if (scale === 1 && file.size <= 1.5 * 1024 * 1024) return file;
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.\w+$/, '') + (type === 'image/png' ? '.png' : '.jpg');
    return new File([blob], name, { type, lastModified: file.lastModified });
  } finally {
    bitmap.close();
  }
}
