import type { PhotoShape } from '@adsapp/shared';
import {
  POSTER_SIZES,
  POSTER_THEMES,
  type PosterDesign,
  type PosterTemplate,
} from './poster-design';
import type { Ctx, Draw } from './poster-paint';
import { badge } from './templates/badge';
import { bold } from './templates/bold';
import { festive } from './templates/festive';
import { flash } from './templates/flash';
import { minimal } from './templates/minimal';

/**
 * Draws the 5 poster templates (one file each in templates/). Everything is in
 * poster pixels (POSTER_SIZES); the caller scales the context for previews and
 * thumbnails, so the preview and the uploaded image are the same drawing.
 */
const TEMPLATES: Record<PosterTemplate, Draw> = { bold, festive, minimal, badge, flash };

/** Draws the poster on a context already scaled to poster pixels. */
export function drawPoster(ctx: Ctx, d: PosterDesign, shape: PhotoShape, family: string) {
  const size = POSTER_SIZES[shape];
  const t = POSTER_THEMES[d.theme] ?? POSTER_THEMES.royal;
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  (TEMPLATES[d.template] ?? bold)(ctx, d, t, family, size);
  ctx.restore();
}
