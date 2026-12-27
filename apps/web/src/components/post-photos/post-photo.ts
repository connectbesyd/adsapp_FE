import type { PhotoShape } from '@adsapp/shared';
import type { UploadedImage } from '@/components/image-field';
import { CENTRED, type Crop, cropPhoto, openPhoto, tooSmall } from '@/lib/photo-crop';

/** A photo of an offer or event post, while its form is open. */
export interface PostPhoto extends UploadedImage {
  /** The file as picked, kept until the form closes so the photo can be moved again. */
  source?: File;
  /** What part of `source` was uploaded. */
  crop?: Crop;
  /** Made with the poster designer: always Tall, or its text would be cut off. */
  poster?: boolean;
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

/**
 * A photo already in the post, cut again for the post's new shape around the same point. One
 * saved earlier (its file is gone), or too small for the shape, stays as it is: the frame then
 * trims it from the middle.
 */
export async function reshape(
  photo: PostPhoto,
  shape: PhotoShape,
  upload: UploadPhoto,
): Promise<PostPhoto> {
  if (!photo.source) return photo;
  const { url, size } = await openPhoto(photo.source);
  URL.revokeObjectURL(url);
  if (tooSmall(size, shape)) return photo;
  return cropAndUpload(photo.source, shape, photo.crop ?? CENTRED, upload);
}
