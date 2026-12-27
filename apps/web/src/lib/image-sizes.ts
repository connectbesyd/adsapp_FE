/**
 * `sizes` hints for `<img srcSet>` (16 Dec 2026): how wide a picture is on screen at each
 * breakpoint, so the browser downloads the right file (`sm` 480, `md` 1080, `lg` 1600 px wide;
 * a 3× phone gets a sharp one, a laptop doesn't download more than it shows).
 *
 * Widths come from the shell's columns (components/shell/app-shell.tsx) and a card's padding:
 *   phones   page padding 12 px a side, card padding 16 px
 *   sm       page padding 16 px a side, card padding 18 px
 *   md       + 72 px icon rail and a 32 px gap (page padding 24 px)
 *   lg       + 260 px menu instead of the rail
 *   xl       + 275 px menu and 322 px right column (two 32 px gaps); the page stops at 1364 px
 *   and the middle column is never wider than 655 px (from 807 px on md, all of lg)
 * Change them together with the shell.
 */

import type { PhotoShape } from '@adsapp/shared';

type Breakpoint = 'base' | 'sm' | 'md' | 'lg' | 'xl';
/** How many pictures share the row, and the gap between them in px. */
type Columns = [count: number, gapPx: number];

/** Width of the page's middle column at each breakpoint, as a CSS length expression. */
const MAIN: { media: string; bp: Breakpoint; width: string }[] = [
  { media: '(min-width: 1364px)', bp: 'xl', width: '655px' },
  { media: '(min-width: 1280px)', bp: 'xl', width: '100vw - 709px' },
  { media: '(min-width: 1024px)', bp: 'lg', width: '655px' },
  { media: '(min-width: 807px)', bp: 'md', width: '655px' },
  { media: '(min-width: 768px)', bp: 'md', width: '100vw - 152px' },
  { media: '(min-width: 640px)', bp: 'sm', width: '100vw - 32px' },
  { media: '', bp: 'base', width: '100vw - 24px' },
];
const ORDER: Breakpoint[] = ['base', 'sm', 'md', 'lg', 'xl'];

/**
 * Sizes for pictures in the middle column. `columns` says how many share the row from each
 * breakpoint up (like Tailwind: `{ base: [1, 0], sm: [2, 12] }` = full width on phones, two
 * with a 12 px gap from `sm`). `inset`: the picture sits inside a card's padding (default).
 */
export function columnImageSizes(
  columns: Partial<Record<Breakpoint, Columns>> = {},
  { inset = true }: { inset?: boolean } = {},
): string {
  const at = (bp: Breakpoint): Columns => {
    for (let i = ORDER.indexOf(bp); i >= 0; i--) {
      const c = columns[ORDER[i]!];
      if (c) return c;
    }
    return [1, 0];
  };
  return MAIN.map(({ media, bp, width }) => {
    const [count, gap] = at(bp);
    const padding = inset ? (bp === 'base' ? 32 : 36) : 0;
    const fixed = width.match(/^(\d+)px$/);
    const less = padding + gap * (count - 1);
    const value = fixed
      ? `${Math.round((Number(fixed[1]) - less) / count)}px`
      : count === 1
        ? `calc(${width} - ${less}px)`
        : `calc((${width} - ${less}px) / ${count})`;
    return media ? `${media} ${value}` : value;
  }).join(', ');
}

/** One picture across a card (the shop page's cover). */
export const FEED_SINGLE = columnImageSizes();
/**
 * Feed posts (offer cards, PhotoFrame): across the whole screen on phones, where posts run
 * edge to edge (under `sm`, 18 Dec 2026); from `sm` across the card but never wider than 416 px
 * (the frame's 520 px height cap at 4:5).
 */
export const FEED_PHOTO = '(min-width: 640px) 416px, 100vw';
/** The same for the shape the post's owner picked: Square stops at 520 px, Wide runs across the card. */
export function feedPhotoSizes(shape: PhotoShape): string {
  if (shape === 'tall') return FEED_PHOTO;
  if (shape === 'square') return '(min-width: 640px) 520px, 100vw';
  return [...columnImageSizes().split(', ').slice(0, -1), '100vw'].join(', ');
}
/** The offer page: across the card on phones, the left half of it from `md` (20 px gap). */
export const OFFER_PAGE = columnImageSizes({ base: [1, 0], md: [2, 20] });
/** Full-width strips on the page itself (area banners). */
export const PAGE_WIDE = columnImageSizes({}, { inset: false });
