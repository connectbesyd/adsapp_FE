import type { PosterDesign, PosterSize, PosterTheme } from './poster-design';
import { setSpacing } from './poster-shapes';
import { blockHeight, type FitOptions, fitText, type Fitted, fontOf } from './poster-text';

/** Space kept free along the edges. */
export const P = 90;
export type Ctx = CanvasRenderingContext2D;
export type Draw = (
  ctx: Ctx,
  d: PosterDesign,
  t: PosterTheme,
  fam: string,
  size: PosterSize,
) => void;

export interface Paint {
  color: string;
  weight: number;
  align: CanvasTextAlign;
  lineHeight: number;
  spacing?: number;
  shadow?: { color: string; blur: number; y: number };
}

export const upper = (s: string) => s.toLocaleUpperCase('en-IN');

/** Letter spacing only for Latin text: spaced-out Malayalam breaks its joined letters. */
export const spacingFor = (s: string, px: number) =>
  /^[\u0000-\u024f\u20b9\s]*$/.test(s) ? px : 0;

export function fit(ctx: Ctx, text: string, fam: string, o: FitOptions, spacing = 0): Fitted {
  setSpacing(ctx, spacingFor(text, spacing));
  const f = fitText(ctx, text, fam, o);
  setSpacing(ctx, 0);
  return f;
}

/** Draws fitted lines from `top`; returns the bottom. */
export function text(ctx: Ctx, f: Fitted, x: number, top: number, fam: string, p: Paint): number {
  const lh = f.size * p.lineHeight;
  if (!f.lines.length) return top;
  ctx.save();
  ctx.font = fontOf(p.weight, f.size, fam);
  setSpacing(ctx, spacingFor(f.lines.join(''), p.spacing ?? 0));
  ctx.fillStyle = p.color;
  ctx.textAlign = p.align;
  ctx.textBaseline = 'middle';
  if (p.shadow) {
    ctx.shadowColor = p.shadow.color;
    ctx.shadowBlur = p.shadow.blur;
    ctx.shadowOffsetY = p.shadow.y;
  }
  f.lines.forEach((l, i) => ctx.fillText(l, x, top + lh * i + lh / 2));
  ctx.restore();
  return top + lh * f.lines.length;
}

/** Width of a one-line fitted text, for pills and side ornaments. */
export function lineWidth(ctx: Ctx, f: Fitted, fam: string, weight: number, spacing = 0): number {
  ctx.save();
  ctx.font = fontOf(weight, f.size, fam);
  setSpacing(ctx, spacingFor(f.lines[0] ?? '', spacing));
  const w = ctx.measureText(f.lines[0] ?? '').width;
  ctx.restore();
  return w;
}

/** Top of a block of height `h` centred in [from, to] (never above `from`). */
export const centreIn = (from: number, to: number, h: number) =>
  from + Math.max(0, (to - from - h) / 2);

/** One-line text centred on `cx`, with a short rule on each side. */
export function flanked(
  ctx: Ctx,
  f: Fitted,
  cx: number,
  cy: number,
  fam: string,
  color: string,
  weight: number,
  spacing: number,
) {
  if (!f.lines.length) return;
  const w = lineWidth(ctx, f, fam, weight, spacing);
  ctx.fillStyle = color;
  ctx.fillRect(cx - w / 2 - 110, cy - 2, 80, 4);
  ctx.fillRect(cx + w / 2 + 30, cy - 2, 80, 4);
  text(ctx, f, cx + spacingFor(f.lines[0] ?? '', spacing) / 2, cy - (f.size * 1.2) / 2, fam, {
    color,
    weight,
    align: 'center',
    lineHeight: 1.2,
    spacing,
  });
}

export interface StackPart {
  text: string;
  o: FitOptions;
  lineHeight: number;
}
export interface Stack {
  big: Fitted;
  det: Fitted;
  gap: number;
  height: number;
}

/**
 * Fits the big text and the details together into `height`: both shrink
 * (the details less) until the block fits, so long text never runs into the
 * bottom line.
 */
export function fitStack(
  ctx: Ctx,
  fam: string,
  big: StackPart,
  det: StackPart,
  gap: number,
  height: number,
): Stack {
  const scaled = (o: FitOptions, s: number) => {
    const max = Math.round(o.max * s);
    return { ...o, max, min: Math.min(o.min, max) };
  };
  let out: Stack | null = null;
  for (let s = 1; s >= 0.4; s -= 0.06) {
    const b = fit(ctx, big.text, fam, scaled(big.o, s));
    const d = fit(ctx, det.text, fam, scaled(det.o, Math.max(s, 0.75)));
    const g = b.lines.length && d.lines.length ? gap : 0;
    out = {
      big: b,
      det: d,
      gap: g,
      height: blockHeight(b, big.lineHeight) + g + blockHeight(d, det.lineHeight),
    };
    if (out.height <= height) break;
  }
  return out!;
}
