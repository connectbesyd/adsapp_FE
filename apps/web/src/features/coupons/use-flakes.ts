'use client';

import { type RefObject, useCallback, useRef } from 'react';
import { lowEndDevice, prefersReducedMotion } from './confetti';

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

const MAX_FLAKES = 140;
/** One flake per move on a low-tier phone, three elsewhere. */
const perMove = () => (lowEndDevice() ? 1 : 3);

/** One frame: move, fade and draw the flakes; again next frame while any are left. */
function animate(
  canvas: RefObject<HTMLCanvasElement | null>,
  flakes: RefObject<Flake[]>,
  animating: RefObject<boolean>,
): void {
  const f = canvas.current;
  const ctx = f?.getContext('2d');
  if (!f || !ctx) {
    animating.current = false;
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  ctx.clearRect(0, 0, f.width / dpr, f.height / dpr);
  flakes.current = flakes.current.filter((p) => p.life > 0);
  for (const p of flakes.current) {
    p.vy += 0.35;
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.035;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
  }
  ctx.globalAlpha = 1;
  if (flakes.current.length) requestAnimationFrame(() => animate(canvas, flakes, animating));
  else animating.current = false;
}

/**
 * Foil flakes falling from the finger while a scratch card is scratched,
 * drawn on their own canvas over the foil. Returns `spawn(at)`; the
 * animation runs only while flakes are in the air. Off with reduced motion.
 */
export function useFlakes(
  canvas: RefObject<HTMLCanvasElement | null>,
  colors: string[],
  spread: number,
) {
  const flakes = useRef<Flake[]>([]);
  const animating = useRef(false);

  return useCallback(
    (at: { x: number; y: number }) => {
      if (prefersReducedMotion()) return;
      for (let i = 0, n = perMove(); i < n; i++) {
        flakes.current.push({
          x: at.x + (Math.random() - 0.5) * spread,
          y: at.y + (Math.random() - 0.5) * spread,
          vx: (Math.random() - 0.5) * 2.4,
          vy: -1 - Math.random() * 2,
          size: 2 + Math.random() * 3.5,
          color: colors[Math.floor(Math.random() * colors.length)]!,
          life: 1,
        });
      }
      if (flakes.current.length > MAX_FLAKES)
        flakes.current.splice(0, flakes.current.length - MAX_FLAKES);
      if (!animating.current) {
        animating.current = true;
        requestAnimationFrame(() => animate(canvas, flakes, animating));
      }
    },
    [canvas, colors, spread],
  );
}
