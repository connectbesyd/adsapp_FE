import { describe, expect, it } from 'vitest';
import { defaultPosterDesign, POSTER_TEXT_LIMITS } from './poster-design';
import { fitText, type TextCtx, wrapLines } from './poster-text';

/** Every character is half the font size wide. */
function fakeCtx(): TextCtx {
  const ctx: TextCtx = {
    font: '400 10px x',
    measureText: (t: string) => {
      const size = Number(/(\d+)px/.exec(ctx.font)?.[1] ?? 10);
      return { width: Array.from(t).length * size * 0.5 };
    },
  };
  return ctx;
}

describe('poster text', () => {
  it('wraps words to the width', () => {
    const ctx = fakeCtx(); // 10 px font: 5 px a character
    expect(wrapLines(ctx, 'big sale on all shirts', 50)).toEqual(['big sale', 'on all', 'shirts']);
  });

  it('keeps the biggest size that fits', () => {
    const ctx = fakeCtx();
    const f = fitText(ctx, '50% OFF', 'x', {
      maxWidth: 700,
      maxLines: 2,
      max: 200,
      min: 40,
      weight: 900,
    });
    expect(f.lines).toEqual(['50% OFF']);
    expect(f.size).toBe(200); // 7 chars × 100 = 700
  });

  it('shrinks long text, and cuts it with … at the smallest size', () => {
    const ctx = fakeCtx();
    const shrunk = fitText(ctx, 'Mega festive sale', 'x', {
      maxWidth: 400,
      maxLines: 1,
      max: 200,
      min: 20,
      weight: 900,
    });
    expect(shrunk.lines).toHaveLength(1);
    expect(shrunk.size).toBeLessThan(200);
    expect(shrunk.size * 0.5 * 'Mega festive sale'.length).toBeLessThanOrEqual(400);

    const cut = fitText(ctx, 'one two three four five six', 'x', {
      maxWidth: 40,
      maxLines: 2,
      max: 20,
      min: 20,
      weight: 500,
    });
    expect(cut.lines).toHaveLength(2);
    expect(cut.lines[1]!.endsWith('…')).toBe(true);
  });

  it('draws nothing for empty text', () => {
    expect(
      fitText(fakeCtx(), '  ', 'x', { maxWidth: 100, maxLines: 2, max: 50, min: 10, weight: 500 })
        .lines,
    ).toEqual([]);
  });

  it('starts from the offer, within the text limits', () => {
    const d = defaultPosterDesign({
      discountLabel: '20% off',
      title: 'x'.repeat(200),
      shopName: 'Ravi Stores',
    });
    expect(d.big).toBe('20% off');
    expect(d.details).toHaveLength(POSTER_TEXT_LIMITS.details);
    expect(d.footer).toBe('Ravi Stores');
    expect(defaultPosterDesign({}).big).toBe('Big sale');
  });
});
