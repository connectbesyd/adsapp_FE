'use client';

import { OFFER_PHOTOS, type PhotoShape } from '@adsapp/shared';
import { useState } from 'react';
import { PhotoGrid } from '@/components/image-field';
import { bestShape, CENTRED, type Crop, openPhoto, type PhotoSize } from '@/lib/photo-crop';
import { CropSheet, type PostPreview } from './crop-sheet';
import { cropAndUpload, type PostPhoto, reshape, type UploadPhoto } from './post-photo';

/** The photo in the sheet: `index` null = a new one. */
interface Open {
  index: number | null;
  file: File | null;
  url: string;
  size: PhotoSize | null;
  crop: Crop;
  /** The shape the sheet starts with. */
  shape: PhotoShape;
  draw?: PostPhoto['draw'];
}

const sameCrop = (a: Crop, b: Crop) => a.x === b.x && a.y === b.y && a.zoom === b.zoom;

/**
 * The photos of an offer or event post (S-08, U-31): up to 3, all in one shape. Picking a photo
 * opens it as the feed will show it, to choose Tall, Square or Wide and move it; it is uploaded
 * in that shape. The first photo starts in the shape that fits it best, the next ones in the
 * post's. Tapping a photo opens it again.
 */
export function PostPhotos({
  photos,
  shape,
  onChange,
  upload,
  post,
  error,
  camera,
}: {
  photos: PostPhoto[];
  shape: PhotoShape;
  onChange: (photos: PostPhoto[], shape: PhotoShape) => void;
  upload: UploadPhoto;
  /** Shown around the photo in the preview. */
  post: PostPreview;
  error?: string;
  camera?: boolean;
}) {
  const [open, setOpen] = useState<Open | null>(null);

  async function openFile(file: File, index: number | null, crop: Crop) {
    const { url, size } = await openPhoto(file);
    const first = index === null && photos.length === 0;
    setOpen({ index, file, url, size, crop, shape: first ? bestShape(size) : shape });
  }

  async function edit(index: number) {
    const photo = photos[index]!;
    if (photo.source) return openFile(photo.source, index, photo.crop ?? CENTRED);
    const { url, draw } = photo;
    setOpen({ index, file: null, url, size: null, crop: CENTRED, shape, draw });
  }

  function close() {
    if (open?.file) URL.revokeObjectURL(open.url);
    setOpen(null);
  }

  async function save(next: PhotoShape, crop: Crop) {
    if (!open) return;
    const { index, file } = open;
    const old = index === null ? null : photos[index]!;
    const unchanged = !!old && next === shape && (!file || sameCrop(old.crop ?? CENTRED, crop));
    if (!unchanged) {
      const mine = file ? cropAndUpload(file, next, crop, upload) : reshape(old!, next, upload);
      const all = await Promise.all([
        ...photos.map((p, i) =>
          i === index ? mine : next === shape ? p : reshape(p, next, upload),
        ),
        ...(index === null ? [mine] : []),
      ]);
      onChange(all, next);
    }
    close();
  }

  return (
    <>
      <PhotoGrid
        label="Photos"
        required
        max={OFFER_PHOTOS.MAX}
        aspect={shape === 'tall' ? 'portrait' : shape === 'wide' ? 'landscape' : 'square'}
        camera={camera}
        photos={photos}
        onChange={(update) => onChange(update(photos), shape)}
        upload={upload}
        onPick={(file) => openFile(file, null, CENTRED)}
        onEdit={edit}
        error={error}
        hint={
          photos.length > 0
            ? 'First photo is the cover. Tap a photo to move it or change its shape.'
            : 'Add a photo, then pick Tall, Square or Wide. JPG, PNG or WebP.'
        }
      />
      {open && (
        <CropSheet
          url={open.url}
          size={open.size}
          crop={open.crop}
          shape={open.shape}
          draw={open.draw}
          post={post}
          others={photos.filter((_, i) => i !== open.index)}
          onSave={save}
          onClose={close}
        />
      )}
    </>
  );
}
