'use client';

import { PHOTO_SHAPE_RATIO, type PhotoShape } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { useEffect, useRef } from 'react';
import { type PosterDesign } from './poster-design';
import { drawPoster } from './poster-draw';
import { ensurePosterFonts, posterContext, posterFontFamily } from './poster-render';

/**
 * A live drawing of the poster. `pixelWidth` is the drawing size in CSS
 * pixels (doubled on sharp screens, at most 2×); the size on screen comes from
 * `className`.
 */
export function PosterCanvas({
  design,
  shape,
  pixelWidth,
  label,
  className,
}: {
  design: PosterDesign;
  /** The post's shape: the poster is drawn in it. */
  shape: PhotoShape;
  pixelWidth: number;
  /** Set for the main preview; thumbnails are decoration. */
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const family = posterFontFamily();
    const draw = () => {
      const ctx = posterContext(canvas, shape, pixelWidth * dpr);
      if (ctx) drawPoster(ctx, design, shape, family);
    };
    draw();
    let alive = true;
    void ensurePosterFonts(family, design).then(() => alive && draw());
    return () => {
      alive = false;
    };
  }, [design, shape, pixelWidth]);

  return (
    <canvas
      ref={ref}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('block h-auto w-full', className)}
      style={{ aspectRatio: PHOTO_SHAPE_RATIO[shape] }}
    />
  );
}
