import type { PhotoShape } from '@adsapp/shared';
import { POSTER_SIZES, type PosterDesign } from './poster-design';
import { drawPoster } from './poster-draw';

/** The app's font stack (Roboto + Noto Sans Malayalam), as the canvas needs it. */
export function posterFontFamily(): string {
  if (typeof document === 'undefined') return 'sans-serif';
  return getComputedStyle(document.body).fontFamily || 'sans-serif';
}

const WEIGHTS = [500, 600, 700, 800, 900];

/**
 * Canvas text doesn't wait for web fonts: load the faces this text needs
 * (Malayalam is only fetched when used), then draw again. Gives up after 3 s
 * so a slow network still gets a poster in a fallback font.
 */
export async function ensurePosterFonts(family: string, d: PosterDesign): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const sample = `${d.top} ${d.big} ${d.details} ${d.footer}`.trim() || 'A';
  const load = Promise.all(
    WEIGHTS.map((w) => document.fonts.load(`${w} 40px ${family}`, sample).catch(() => [])),
  );
  await Promise.race([load, new Promise((r) => setTimeout(r, 3000))]);
}

/** Sizes the canvas for `pixelWidth` and scales it to poster pixels; null without 2D canvas. */
export function posterContext(canvas: HTMLCanvasElement, shape: PhotoShape, pixelWidth: number) {
  const size = POSTER_SIZES[shape];
  const width = Math.round(pixelWidth);
  const height = Math.round((pixelWidth * size.height) / size.width);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const s = width / size.width;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  return ctx;
}

/** The full-size poster in the post's shape, as a JPEG ready for the normal offer-photo upload. */
export async function renderPosterFile(d: PosterDesign, shape: PhotoShape): Promise<File> {
  const family = posterFontFamily();
  await ensurePosterFonts(family, d);
  const canvas = document.createElement('canvas');
  const ctx = posterContext(canvas, shape, POSTER_SIZES[shape].width);
  if (!ctx) throw new Error("This browser can't make posters. Add a photo instead.");
  drawPoster(ctx, d, shape, family);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.93),
  );
  if (!blob) throw new Error("Couldn't make the poster. Try again.");
  return new File([blob], `poster-${Date.now()}.jpg`, { type: 'image/jpeg' });
}
