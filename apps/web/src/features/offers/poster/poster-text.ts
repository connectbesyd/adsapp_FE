/** Text layout for the poster canvas: wrap words, shrink until the text fits. */

/** The part of a 2D context the text helpers use (a fake one in tests). */
export interface TextCtx {
  font: string;
  measureText(text: string): { width: number };
}

export interface FitOptions {
  maxWidth: number;
  maxLines: number;
  /** Largest and smallest font size, in poster pixels. */
  max: number;
  min: number;
  weight: number;
}

export interface Fitted {
  size: number;
  lines: string[];
}

export const fontOf = (weight: number, size: number, family: string) =>
  `${weight} ${size}px ${family}`;

/** Greedy word wrap; a word wider than the line stays on a line of its own. */
export function wrapLines(ctx: TextCtx, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (!line || ctx.measureText(next).width <= maxWidth) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Cuts a line to fit, ending in "…". */
function ellipsize(ctx: TextCtx, line: string, maxWidth: number): string {
  if (ctx.measureText(line).width <= maxWidth) return line;
  const chars = Array.from(line);
  while (chars.length > 1 && ctx.measureText(`${chars.join('')}…`).width > maxWidth) chars.pop();
  return `${chars.join('').trimEnd()}…`;
}

/**
 * The biggest size from `max` down to `min` at which the text fits in
 * `maxLines` lines of `maxWidth`. At `min` whatever still doesn't fit is cut
 * with "…". Leaves `ctx.font` set to the chosen size.
 */
export function fitText(ctx: TextCtx, text: string, family: string, o: FitOptions): Fitted {
  if (!text.trim()) return { size: o.min, lines: [] };
  let size = o.max;
  while (size > o.min) {
    ctx.font = fontOf(o.weight, size, family);
    const lines = wrapLines(ctx, text, o.maxWidth);
    if (lines.length <= o.maxLines && lines.every((l) => ctx.measureText(l).width <= o.maxWidth))
      return { size, lines };
    size = Math.max(o.min, size - Math.max(2, Math.round(size * 0.06)));
  }
  ctx.font = fontOf(o.weight, o.min, family);
  const all = wrapLines(ctx, text, o.maxWidth);
  const lines = all.slice(0, o.maxLines).map((l) => ellipsize(ctx, l, o.maxWidth));
  if (all.length > o.maxLines) {
    const last = lines.length - 1;
    lines[last] = ellipsize(ctx, `${lines[last]!.replace(/…$/, '')}…`, o.maxWidth);
  }
  return { size: o.min, lines };
}

/** Height of a fitted block at the given line height (a multiple of the size). */
export const blockHeight = (f: Fitted, lineHeight: number) => f.lines.length * f.size * lineHeight;
