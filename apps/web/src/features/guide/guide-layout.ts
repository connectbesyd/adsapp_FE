/** Where the spotlight and the mascot's bubble go. Plain numbers in, plain numbers out. */

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Corner radius, so the ring follows the button's own shape. */
  radius: number;
}
export interface Size {
  width: number;
  height: number;
}

/** Between the ring and the thing it points at. */
export const RING = 6;
/** Between the ring and the bubble. */
const GAP = 14;
/** Kept free at the screen's edges. */
export const EDGE = 12;
/** A tall post is lit as far as leaves room for the bubble under it, but at least this share of the screen. */
const MIN_SHARE = 0.3;
/** Up to this share of the screen's width, the bubble fits beside it and all of it is lit. */
const NARROW = 0.4;

/** The lit area: the rects as one box, a little bigger, and a wide one only as tall as leaves room for the bubble. */
export function ringBox(
  rects: { left: number; top: number; right: number; bottom: number }[],
  radius: number,
  screen: Size,
  bubbleHeight: number,
  pad = RING,
): Box | null {
  if (rects.length === 0) return null;
  const left = Math.max(2, Math.min(...rects.map((r) => r.left)) - pad);
  const top = Math.max(2, Math.min(...rects.map((r) => r.top)) - pad);
  const right = Math.min(screen.width - 2, Math.max(...rects.map((r) => r.right)) + pad);
  const bottom = Math.min(screen.height - 2, Math.max(...rects.map((r) => r.bottom)) + pad);
  const narrow = right - left <= screen.width * NARROW;
  const room = screen.height - top - GAP - bubbleHeight - EDGE;
  const height = Math.min(
    bottom - top,
    narrow ? Infinity : Math.max(room, screen.height * MIN_SHARE),
  );
  if (right <= left || height <= 0) return null;
  return { left, top, width: right - left, height, radius: radius + pad };
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, Math.max(min, max)));

/**
 * The bubble's top left corner. Beside things in a side column, under things at the top, above
 * things at the bottom; in the middle when there is nothing to point at. Always on screen.
 */
export function bubblePlace(box: Box | null, bubble: Size, screen: Size): { x: number; y: number } {
  const maxX = screen.width - bubble.width - EDGE;
  const maxY = screen.height - bubble.height - EDGE;
  if (!box)
    return {
      x: clamp((screen.width - bubble.width) / 2, EDGE, maxX),
      y: clamp((screen.height - bubble.height) / 2, EDGE, maxY),
    };
  const right = box.left + box.width;
  const bottom = box.top + box.height;
  const alongX = clamp(box.left + box.width / 2 - bubble.width / 2, EDGE, maxX);

  // Beside it, if it is in the page rather than in the top bar.
  const alongY = clamp(box.top + box.height / 2 - bubble.height / 2, EDGE, maxY);
  if (box.top > 96 && right + GAP <= maxX) return { x: right + GAP, y: alongY };
  if (box.top > 96 && box.left - GAP - bubble.width >= EDGE)
    return { x: box.left - GAP - bubble.width, y: alongY };
  if (bottom + GAP <= maxY) return { x: alongX, y: bottom + GAP };
  if (box.top - GAP - bubble.height >= EDGE) return { x: alongX, y: box.top - GAP - bubble.height };
  return { x: alongX, y: maxY };
}
