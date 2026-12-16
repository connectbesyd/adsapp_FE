import { describe, expect, it } from 'vitest';
import { columnImageSizes, FEED_PHOTO, FEED_SINGLE, PAGE_WIDE } from './image-sizes';

describe('columnImageSizes', () => {
  it('gives a card-wide picture the middle column minus the card padding', () => {
    expect(FEED_SINGLE).toBe(
      '(min-width: 1364px) 619px, (min-width: 1280px) calc(100vw - 709px - 36px), ' +
        '(min-width: 1024px) 619px, (min-width: 807px) 619px, (min-width: 768px) calc(100vw - 152px - 36px), ' +
        '(min-width: 640px) calc(100vw - 32px - 36px), calc(100vw - 24px - 32px)',
    );
  });

  it('splits the row between pictures from the breakpoint up, less the gaps', () => {
    const parts = columnImageSizes({ base: [1, 0], sm: [2, 12] }).split(', ');
    expect(parts[0]).toBe('(min-width: 1364px) 304px'); // (619 − 12) / 2, rounded
    expect(parts[2]).toBe('(min-width: 1024px) 304px'); // the column stops at 655 px
    expect(parts[5]).toBe('(min-width: 640px) calc((100vw - 32px - 48px) / 2)');
    expect(parts[6]).toBe('calc(100vw - 24px - 32px)'); // phones: one across
  });

  it('feed photos stop at 416 px, the width of a 520 px tall 4:5 frame', () => {
    expect(FEED_PHOTO).toBe('(min-width: 472px) 416px, calc(100vw - 24px - 32px)');
  });

  it('leaves out the card padding for pictures on the page itself', () => {
    expect(PAGE_WIDE.split(', ')[0]).toBe('(min-width: 1364px) 655px');
    expect(columnImageSizes({ base: [3, 8] }, { inset: false }).split(', ')[0]).toBe(
      '(min-width: 1364px) 213px',
    );
  });
});
