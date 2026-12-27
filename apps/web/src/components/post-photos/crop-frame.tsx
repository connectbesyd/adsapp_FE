'use client';

import { PHOTO_SHAPE_RATIO, type PhotoShape } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { type KeyboardEvent, type PointerEvent, useRef } from 'react';
import { type Crop, cropStyle, type PhotoSize } from '@/lib/photo-crop';

/** One arrow key press moves the photo by this part of the frame. */
const KEY_STEP = 0.05;

/**
 * The post's photo frame with the photo in it: drag to move (or the arrow keys), pinch or +/−
 * to zoom. `size` null = the photo can't be moved (saved earlier, or a designed poster).
 */
export function CropFrame({
  url,
  size,
  shape,
  crop,
  onMove,
}: {
  url: string;
  size: PhotoSize | null;
  shape: PhotoShape;
  /** Already clamped (`clampCrop`). */
  crop: Crop;
  /** By which part of the frame the photo moved, and how much it zoomed (`moveCrop`). */
  onMove: (dx: number, dy: number, zoomBy?: number) => void;
}) {
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const frame = 'bg-canvas relative w-full overflow-hidden';
  const ratio = { aspectRatio: PHOTO_SHAPE_RATIO[shape] };

  if (!size) {
    return (
      <div className={frame} style={ratio}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local preview or CDN */}
        <img src={url} alt="Your photo" className="size-full object-cover" />
      </div>
    );
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const all = fingers.current;
    const from = all.get(e.pointerId);
    if (!from) return;
    const to = { x: e.clientX, y: e.clientY };
    const box = e.currentTarget.getBoundingClientRect();
    // Two fingers: each one's move counts half, and the gap between them sets the zoom.
    const other = [...all].find(([id]) => id !== e.pointerId)?.[1];
    const gap = (p: { x: number; y: number }) => Math.hypot(p.x - other!.x, p.y - other!.y) || 1;
    const share = other ? 0.5 : 1;
    onMove(
      ((to.x - from.x) / box.width) * share,
      ((to.y - from.y) / box.height) * share,
      other ? gap(to) / gap(from) : 1,
    );
    all.set(e.pointerId, to);
  }
  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    fingers.current.delete(e.pointerId);
  }

  function onKeyDown(e: KeyboardEvent) {
    const steps: Record<string, [number, number, number?]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
      '+': [0, 0, 1.1],
      '=': [0, 0, 1.1],
      '-': [0, 0, 1 / 1.1],
    };
    const step = steps[e.key];
    if (!step) return;
    e.preventDefault();
    onMove(...step);
  }

  return (
    <div
      role="group"
      tabIndex={0}
      aria-label="Your photo in the feed. Drag it, or use the arrow keys, to move it."
      className={cn(
        frame,
        'focus-visible:ring-primary/60 cursor-grab touch-none select-none focus-visible:ring-2 focus-visible:outline-none active:cursor-grabbing',
      )}
      style={ratio}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={onKeyDown}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the picked file */}
      <img
        src={url}
        alt=""
        draggable={false}
        className="pointer-events-none absolute max-w-none"
        style={cropStyle(size, shape, crop)}
      />
    </div>
  );
}
