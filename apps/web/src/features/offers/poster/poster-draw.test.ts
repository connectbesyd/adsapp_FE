import { PHOTO_SHAPE_RATIO, PHOTO_SHAPES } from '@adsapp/shared';
import { describe, expect, it } from 'vitest';
import {
  POSTER_SIZES,
  POSTER_TEMPLATES,
  POSTER_TEXT_LIMITS,
  type PosterDesign,
} from './poster-design';
import { drawPoster } from './poster-draw';
import type { Ctx } from './poster-paint';

interface Box {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** A canvas that only remembers where text went. A character is 0.55 of the font size wide. */
function recorder() {
  const boxes: Box[] = [];
  let at = { x: 0, y: 0 };
  const saved: { x: number; y: number }[] = [];
  const state: Record<string, unknown> = { font: '', textAlign: 'left' };
  const size = () => Number(/([\d.]+)px/.exec(String(state.font))?.[1]);
  const width = (t: string) => Array.from(t).length * size() * 0.55;
  const gradient = { addColorStop: () => {} };
  const methods: Record<string, unknown> = {
    save: () => saved.push({ ...at }),
    restore: () => (at = saved.pop()!),
    translate: (x: number, y: number) => (at = { x: at.x + x, y: at.y + y }),
    measureText: (t: string) => ({ width: width(t) }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    fillText: (text: string, x: number, y: number) => {
      const w = width(text);
      const left = at.x + x - (state.textAlign === 'center' ? w / 2 : 0);
      const middle = at.y + y;
      boxes.push({
        text,
        left,
        right: left + w,
        // Letters are a little lower than the font size; the Bold design sets its lines that tight.
        top: middle - size() * 0.45,
        bottom: middle + size() * 0.45,
      });
    },
  };
  const ctx = new Proxy(state, {
    get: (s, key: string) => (key in s ? s[key] : (methods[key] ?? (() => {}))),
    set: (s, key: string, value) => {
      s[key] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as Ctx, boxes };
}

const words = (n: number) => 'Festival offer on everything '.repeat(9).slice(0, n).trim();
const SHORT = {
  top: 'Special offer',
  big: '50% OFF',
  details: 'All shirts',
  footer: 'Ravi Stores',
};
const LONG = {
  top: words(POSTER_TEXT_LIMITS.top),
  big: words(POSTER_TEXT_LIMITS.big),
  details: words(POSTER_TEXT_LIMITS.details),
  footer: words(POSTER_TEXT_LIMITS.footer),
};

describe('drawPoster', () => {
  it('has a size of each shape', () => {
    for (const shape of PHOTO_SHAPES) {
      const { width, height } = POSTER_SIZES[shape];
      expect(width / height).toBeCloseTo(PHOTO_SHAPE_RATIO[shape], 5);
    }
  });

  describe.each(PHOTO_SHAPES)('%s', (shape) => {
    const { width, height } = POSTER_SIZES[shape];
    it.each(
      POSTER_TEMPLATES.flatMap((template) => [
        { template, length: 'short', words: SHORT },
        { template, length: 'long', words: LONG },
      ]),
    )('$template, $length text: all inside, no line over another', ({ template, words: w }) => {
      const { ctx, boxes } = recorder();
      const design: PosterDesign = { template, theme: 'royal', ...w };
      drawPoster(ctx, design, shape, 'x');
      expect(boxes.length).toBeGreaterThanOrEqual(4);
      for (const b of boxes) {
        expect(b.left, b.text).toBeGreaterThanOrEqual(30);
        expect(b.right, b.text).toBeLessThanOrEqual(width - 30);
        expect(b.top, b.text).toBeGreaterThanOrEqual(30);
        expect(b.bottom, b.text).toBeLessThanOrEqual(height - 30);
      }
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          const over = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          expect(over, `"${a.text}" over "${b.text}"`).toBe(false);
        }
      }
    });
  });
});
