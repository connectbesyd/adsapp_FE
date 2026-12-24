'use client';

import { RADII_KM } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { type CSSProperties, type KeyboardEvent, useCallback, useEffect, useId, useRef, useState } from 'react';

type Radius = (typeof RADII_KM)[number];

const GLIDE_MS = 220;

/**
 * "Show results within" as a drag bar (16 Dec 2026). The value still snaps to
 * the radii the API allows (RADII_KM: 1, 3, 5, 10, 20, 30, 50 km), equally spaced;
 * anything else would be refused. While dragging, the thumb follows the finger
 * freely and the label shows the nearest stop; on release it glides to that
 * stop and only then is the radius saved. Arrow keys, Home/End and the stops
 * under the bar move one stop at a time with the same glide.
 *
 * The farther the radius, the deeper the pink (16 Dec 2026): `--t` runs 0 → 1
 * from 1 km to 50 km and sets the bar's shade (light pink → deep pink). It
 * follows the thumb frame by frame, so it changes smoothly.
 */
export function RadiusSlider({ value, onChange, className }: { value: number; onChange: (r: Radius) => void; className?: string }) {
  const id = useId();
  const last = RADII_KM.length - 1;
  const index = Math.max(0, RADII_KM.indexOf(value as Radius));

  // `pos` is where the thumb is drawn (0..last, fractional while dragging or gliding).
  const [pos, setPos] = useState(index);
  const posRef = useRef(index);
  const dragging = useRef(false);
  const frame = useRef<number | null>(null);

  const draw = useCallback((p: number) => {
    posRef.current = p;
    setPos(p);
  }, []);

  const glideTo = useCallback(
    (target: number) => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      const from = posRef.current;
      if (from === target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        draw(target);
        return;
      }
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / GLIDE_MS);
        const eased = 1 - (1 - t) ** 3; // ease-out cubic
        draw(from + (target - from) * eased);
        frame.current = t < 1 ? requestAnimationFrame(step) : null;
      };
      frame.current = requestAnimationFrame(step);
    },
    [draw],
  );

  // The saved radius changed (a stop tapped, a key, a release, or from outside): glide there.
  useEffect(() => {
    if (!dragging.current) glideTo(index);
  }, [index, glideTo]);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  const pick = (i: number) => {
    const clamped = Math.min(last, Math.max(0, i));
    if (clamped === index) glideTo(clamped);
    else onChange(RADII_KM[clamped] ?? RADII_KM[0]);
  };

  const release = () => {
    if (!dragging.current) return;
    dragging.current = false;
    pick(Math.round(posRef.current));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      PageUp: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      PageDown: index - 1,
      Home: 0,
      End: last,
    };
    const next = moves[e.key];
    if (next === undefined) return;
    e.preventDefault();
    dragging.current = false;
    pick(next);
  };

  const nearest = Math.round(pos);
  const t = pos / last;

  return (
    <div
      style={
        {
          '--t': t,
          '--p': `${t * 100}%`,
          '--shade': 'color-mix(in oklab, var(--color-accent-strong) calc(var(--t) * 100%), #ff8fdc)',
        } as CSSProperties
      }
      className={cn('flex flex-col gap-3', className)}
    >
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-ink text-sm font-semibold">
          Show results within
        </label>
        <span className="bg-surface text-accent-ink ring-accent/20 rounded-full ring-1 px-3 py-1 text-base font-bold tabular-nums" aria-hidden>
          {RADII_KM[nearest]} km
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={last}
        step="any"
        value={pos}
        aria-valuetext={`${RADII_KM[nearest]} km`}
        onChange={(e) => {
          if (frame.current !== null) cancelAnimationFrame(frame.current);
          frame.current = null;
          dragging.current = true;
          draw(Number(e.target.value));
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onTouchEnd={release}
        onMouseUp={release}
        onBlur={release}
        onKeyDown={onKeyDown}
        className={cn(
          // A tall hit area (44 px) around an 8 px track; the part up to the thumb is pink, deeper the farther it goes.
          // The empty part is a see-through ink wash so it sits on any card tint, light or dark mode.
          'h-11 w-full cursor-pointer touch-none appearance-none bg-transparent focus-visible:outline-none',
          '[&::-webkit-slider-runnable-track]:h-2 [&::-webkit-slider-runnable-track]:rounded-full',
          '[&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,color-mix(in_oklab,var(--shade)_45%,var(--color-surface)),var(--shade)_var(--p),color-mix(in_oklab,var(--color-ink)_10%,transparent)_var(--p))]',
          '[&::-webkit-slider-thumb]:-mt-2.5 [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full',
          '[&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-(--shade) [&::-webkit-slider-thumb]:shadow-pop',
          '[&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-150 active:[&::-webkit-slider-thumb]:scale-110',
          'focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-accent/30',
          '[&::-moz-range-track]:h-2 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[color-mix(in_oklab,var(--color-ink)_10%,transparent)]',
          '[&::-moz-range-progress]:h-2 [&::-moz-range-progress]:rounded-full [&::-moz-range-progress]:bg-(--shade)',
          '[&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-(--shade) [&::-moz-range-thumb]:shadow-pop',
          'focus-visible:[&::-moz-range-thumb]:ring-4 focus-visible:[&::-moz-range-thumb]:ring-accent/30',
        )}
      />
      {/* Stops under the bar, each under its spot; a tap glides there (the bar itself is the keyboard control). */}
      <div className="relative -mt-2 h-6 px-3.5" aria-hidden>
        <div className="relative h-full">
          {RADII_KM.map((r, i) => (
            <button
              key={r}
              type="button"
              tabIndex={-1}
              onClick={() => pick(i)}
              style={{ left: `${(i / last) * 100}%` }}
              className={cn(
                'absolute top-0 -translate-x-1/2 rounded-full px-1.5 text-xs whitespace-nowrap tabular-nums transition-colors',
                i === nearest ? 'text-accent-ink font-bold' : i < nearest ? 'text-ink font-medium' : 'text-muted',
              )}
            >
              {r} km
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
