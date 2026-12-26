import { describe, expect, it } from 'vitest';
import { type Box, bubblePlace, EDGE, ringBox } from './guide-layout';

const PHONE = { width: 390, height: 844 };
const LAPTOP = { width: 1440, height: 900 };
const BUBBLE = { width: 366, height: 170 };
const rect = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});
const overlaps = (box: Box, at: { x: number; y: number }, size = BUBBLE) =>
  at.x < box.left + box.width &&
  at.x + size.width > box.left &&
  at.y < box.top + box.height &&
  at.y + size.height > box.top;

describe('ringBox', () => {
  it('goes round the thing with a little room, following its corners', () => {
    expect(ringBox([rect(100, 200, 56, 56)], 28, PHONE, BUBBLE.height)).toEqual({ left: 94, top: 194, width: 68, height: 68, radius: 34 });
  });

  it('joins several things into one box', () => {
    expect(ringBox([rect(20, 100, 300, 50), rect(20, 160, 300, 50)], 10, PHONE, BUBBLE.height)).toMatchObject({ top: 94, height: 122 });
  });

  it('stays on the screen, and lights a tall post as far as the bubble leaves room for', () => {
    const box = ringBox([rect(0, 80, 390, 2000)], 0, PHONE, BUBBLE.height)!;
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.left + box.width).toBeLessThanOrEqual(PHONE.width);
    expect(box.height).toBeGreaterThan(PHONE.height / 2);
    const at = bubblePlace(box, BUBBLE, PHONE);
    expect(overlaps(box, at)).toBe(false);
    expect(at.y + BUBBLE.height).toBeLessThanOrEqual(PHONE.height - EDGE);
  });

  it('lights all of a tall thing that is narrow, like the events column', () => {
    expect(ringBox([rect(1056, 200, 322, 600)], 10, LAPTOP, BUBBLE.height)!.height).toBe(612);
  });

  it('is nothing when there is nothing on screen', () => {
    expect(ringBox([], 0, PHONE, BUBBLE.height)).toBeNull();
    expect(ringBox([rect(20, 2000, 100, 40)], 0, PHONE, BUBBLE.height)).toBeNull();
  });
});

describe('bubblePlace', () => {
  it.each([
    ['the top bar', PHONE, rect(278, 10, 44, 44)],
    ['a bottom tab', PHONE, rect(78, 780, 78, 64)],
    ['a + menu row', PHONE, rect(24, 456, 342, 56)],
    ['the header on a laptop', LAPTOP, rect(1307, 28, 71, 40)],
    ['the side column on a laptop', LAPTOP, rect(80, 648, 239, 48)],
    ['the events column on a laptop', LAPTOP, rect(1056, 382, 322, 480)],
  ])('never covers %s, and stays on screen', (_, screen, target) => {
    const box = ringBox([target], 12, screen, BUBBLE.height)!;
    const at = bubblePlace(box, BUBBLE, screen);
    expect(overlaps(box, at)).toBe(false);
    expect(at.x).toBeGreaterThanOrEqual(EDGE);
    expect(at.y).toBeGreaterThanOrEqual(EDGE);
    expect(at.x + BUBBLE.width).toBeLessThanOrEqual(screen.width - EDGE);
    expect(at.y + BUBBLE.height).toBeLessThanOrEqual(screen.height - EDGE);
  });

  it('sits in the middle when there is nothing to point at', () => {
    expect(bubblePlace(null, BUBBLE, PHONE)).toEqual({ x: 12, y: 337 });
  });
});
