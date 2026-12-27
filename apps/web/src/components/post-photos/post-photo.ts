import type { PhotoShape } from '@adsapp/shared';
import type { UploadedImage } from '@/components/image-field';
import { CENTRED, type Crop, cropPhoto, openPhoto, tooSmall } from '@/lib/photo-crop';

/** A photo of an offer or event post, while its form is open. */
export interface PostPhoto extends UploadedImage {
  /** The file as picked, kept until the form closes so the photo can be moved again. */
  source?: File;
  /** What part of `source` was uploaded. */
  crop?: Crop;
  /** Made with the poster designer: draws it again in another shape, so no text is cut off. */
  draw?: (shape: PhotoShape) => Promise<File>;
}

export type UploadPhoto = (file: File, onProgress: (f: number) => void) => Promise<string>;

/** Crops the picked file to the post's shape and uploads it. */
export async function cropAndUpload(
  source: File,
  shape: PhotoShape,
  crop: Crop,
  upload: UploadPhoto,
): Promise<PostPhoto> {
  const file = await cropPhoto(source, shape, crop);
  const key = await upload(file, () => {});
  return { key, url: URL.createObjectURL(file), source, crop };
}

/** Saved earlier, so its file is gone: in another shape the frame trims it from the middle. */
export const isFixed = (photo: PostPhoto) => !photo.source && !photo.draw;

/**
 * A photo already in the post, for the post's new shape: a designed poster is drawn again, any
 * other is cut again around the same point. A fixed one, or one too small for the shape, stays
 * as it is.
 */
export async function reshape(
  photo: PostPhoto,
  shape: PhotoShape,
  upload: UploadPhoto,
): Promise<PostPhoto> {
  if (photo.draw) {
    const file = await photo.draw(shape);
    const key = await upload(file, () => {});
    return { ...photo, key, url: URL.createObjectURL(file) };
  }
  if (!photo.source) return photo;
  const { url, size } = await openPhoto(photo.source);
  URL.revokeObjectURL(url);
  if (tooSmall(size, shape)) return photo;
  return cropAndUpload(photo.source, shape, photo.crop ?? CENTRED, upload);
}
