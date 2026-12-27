import {
  IMAGE_PROFILES,
  PHOTO_SHAPE_RATIO,
  PHOTO_SHAPES,
  type PhotoShape,
  SHOP_LIMITS,
} from '@adsapp/shared';

/**
 * Cropping a post's photo to its shape (Tall 4:5, Square 1:1, Wide 16:9; 27 Dec 2026). The
 * maths is in fractions of the photo, so the same numbers place the photo on screen
 * (`cropStyle`) and cut the file that is uploaded (`cropPhoto`): what the owner sees is
 * what people get. The server still checks and resizes every upload.
 */

export interface PhotoSize {
  width: number;
  height: number;
}

/** What the frame shows: the photo's point in its middle (0–1 of each side), and the zoom (1 = just fills it). */
export interface Crop {
  x: number;
  y: number;
  zoom: number;
}

export const CENTRED: Crop = { x: 0.5, y: 0.5, zoom: 1 };
const MAX_ZOOM = 4;
/** The server refuses a photo whose shorter side is under this (offer and event photos). */
export const MIN_SIDE = Math.max(
  IMAGE_PROFILES.poster.minShortSide ?? 0,
  IMAGE_PROFILES.event.minShortSide ?? 0,
);
/** Nothing wider is ever shown, so nothing wider is uploaded. */
const MAX_WIDTH = IMAGE_PROFILES.poster.sizes.lg.width;
/** A photo that already has the shape is uploaded as it is, up to this size. */
const KEEP_BYTES = 1.5 * 1024 * 1024;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** The part of the photo the frame shows, as fractions of its width and height. */
export function visiblePart(photo: PhotoSize, shape: PhotoShape, zoom: number) {
  const frame = PHOTO_SHAPE_RATIO[shape];
  const ratio = photo.width / photo.height;
  return { w: Math.min(1, frame / ratio) / zoom, h: Math.min(1, ratio / frame) / zoom };
}

/** The shorter side of the crop in pixels, not zoomed. */
function shortSide(photo: PhotoSize, shape: PhotoShape): number {
  const part = visiblePart(photo, shape, 1);
  return Math.min(part.w * photo.width, part.h * photo.height);
}

/** Even the whole width or height of the photo is too small for this shape. */
export function tooSmall(photo: PhotoSize, shape: PhotoShape): boolean {
  return Math.round(shortSide(photo, shape)) < MIN_SIDE;
}

/**
 * The shape that cuts the least off the photo: what a post's first photo starts as, so a wide
 * banner doesn't lose its sides. A 4:3 photo loses as much in Square as in Wide; it starts Wide,
 * which keeps its sides.
 */
export function bestShape(photo: PhotoSize): PhotoShape {
  const kept = (shape: PhotoShape) => {
    const { w, h } = visiblePart(photo, shape, 1);
    return w * h;
  };
  let best: PhotoShape = 'tall';
  for (const shape of PHOTO_SHAPES) {
    if (!tooSmall(photo, shape) && kept(shape) > kept(best) - 0.005) best = shape;
  }
  return best;
}

/** How far the photo can be zoomed before the crop is too small for the server. */
export function maxZoom(photo: PhotoSize, shape: PhotoShape): number {
  return clamp(shortSide(photo, shape) / MIN_SIDE, 1, MAX_ZOOM);
}

/** Keeps the zoom in range and the frame full: no empty edge ever shows. */
export function clampCrop(photo: PhotoSize, shape: PhotoShape, crop: Crop): Crop {
  const zoom = clamp(crop.zoom, 1, maxZoom(photo, shape));
  const { w, h } = visiblePart(photo, shape, zoom);
  return { zoom, x: clamp(crop.x, w / 2, 1 - w / 2), y: clamp(crop.y, h / 2, 1 - h / 2) };
}

/** The crop after the photo moves by a part of the frame (0.1 = a tenth of it) and zooms. */
export function moveCrop(
  photo: PhotoSize,
  shape: PhotoShape,
  crop: Crop,
  dx: number,
  dy: number,
  zoomBy = 1,
): Crop {
  const from = clampCrop(photo, shape, crop);
  const { w, h } = visiblePart(photo, shape, from.zoom);
  return clampCrop(photo, shape, {
    x: from.x - dx * w,
    y: from.y - dy * h,
    zoom: from.zoom * zoomBy,
  });
}

/** Where the photo sits inside a frame of the shape (`position: absolute`). */
export function cropStyle(photo: PhotoSize, shape: PhotoShape, crop: Crop) {
  const { w, h } = visiblePart(photo, shape, crop.zoom);
  return {
    width: `${100 / w}%`,
    height: `${100 / h}%`,
    left: `${50 - (100 * crop.x) / w}%`,
    top: `${50 - (100 * crop.y) / h}%`,
  };
}

/** The crop in the photo's own pixels. */
export function cropRect(photo: PhotoSize, shape: PhotoShape, crop: Crop) {
  const c = clampCrop(photo, shape, crop);
  const { w, h } = visiblePart(photo, shape, c.zoom);
  const width = Math.max(1, Math.round(w * photo.width));
  const height = Math.max(1, Math.round(h * photo.height));
  return {
    x: clamp(Math.round((c.x - w / 2) * photo.width), 0, photo.width - width),
    y: clamp(Math.round((c.y - h / 2) * photo.height), 0, photo.height - height),
    width,
    height,
  };
}

/** The picked file isn't a photo this browser can open. */
export class UnreadablePhoto extends Error {
  constructor() {
    super("This photo can't be opened. Use another JPG, PNG or WebP photo.");
  }
}

/** Opens a picked file, upright. Revoke `url` once it is no longer shown. */
export async function openPhoto(
  file: File,
): Promise<{ url: string; image: HTMLImageElement; size: PhotoSize }> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new UnreadablePhoto();
  } catch {
    URL.revokeObjectURL(url);
    throw new UnreadablePhoto();
  }
  return { url, image, size: { width: image.naturalWidth, height: image.naturalHeight } };
}

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));

/** Cuts the crop out of the photo: a new file in the post's shape, at most 1,600 px wide. */
export async function cropPhoto(file: File, shape: PhotoShape, crop: Crop): Promise<File> {
  const { url, image, size } = await openPhoto(file);
  try {
    const rect = cropRect(size, shape, crop);
    const whole = rect.width >= size.width - 1 && rect.height >= size.height - 1;
    if (whole && size.width <= MAX_WIDTH && file.size <= KEEP_BYTES) return file;

    const canvas = document.createElement('canvas');
    canvas.width = Math.min(rect.width, MAX_WIDTH);
    canvas.height = Math.round(canvas.width / PHOTO_SHAPE_RATIO[shape]);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new UnreadablePhoto();
    ctx.imageSmoothingQuality = 'high';
    const draw = () =>
      ctx.drawImage(
        image,
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    const name = file.name.replace(/\.\w+$/, '');
    // PNG stays PNG (designed posters keep sharp text), unless that makes a huge file.
    if (file.type === 'image/png') {
      draw();
      const png = await toBlob(canvas, 'image/png');
      if (png && png.size <= SHOP_LIMITS.MAX_UPLOAD_BYTES) {
        return new File([png], `${name}.png`, { type: 'image/png' });
      }
    }
    // JPEG has no see-through parts: put them on white, not black.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    draw();
    const jpeg = await toBlob(canvas, 'image/jpeg');
    if (!jpeg) throw new UnreadablePhoto();
    return new File([jpeg], `${name}.jpg`, { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(url);
  }
}
