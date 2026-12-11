'use client';

import { type CouponDesign } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { Coins, Pointer } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { buzz } from './confetti';
import { clearedShare, COVERS, paintCover } from './scratch-cover';
import { playRevealSound, unlockSound } from './scratch-sound';
import { useFlakes } from './use-flakes';

/** Share of the panel that has to be scratched off before the rest falls away. */
const REVEAL_AT = 0.5;
const BRUSH = 16;
/** The flakes layer reaches past the panel so flakes can fall out of it. */
const PAD = 12;
const FALL = 28;

/**
 * The scratch-off panel of a coupon ticket (U-14): foil in the coupon's
 * design over just the code, like a lottery ticket; the rest of the ticket
 * stays as it is. Flakes fall and the phone buzzes lightly while scratching
 * (silent); past REVEAL_AT the foil fades, the reveal sound plays and
 * `onReveal` runs once. Keyboard and screen-reader users get a reveal button.
 */
export function ScratchPanel({
  design = 'classic',
  onReveal,
  label = 'Scratch here',
  className,
  children,
}: {
  design?: CouponDesign;
  onReveal: () => void;
  label?: string;
  /** Size and corner rounding of the panel. */
  className?: string;
  /** What's under the foil: the code. */
  children: ReactNode;
}) {
  const palette = COVERS[design] ?? COVERS.classic;
  const box = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLCanvasElement>(null);
  const flakesCanvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const moves = useRef(0);
  const done = useRef(false);
  const spawnFlakes = useFlakes(flakesCanvas, palette.stops, BRUSH);
  const [started, setStarted] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const reveal = useCallback(() => {
    if (done.current) return;
    done.current = true;
    setStarted(true);
    setRevealed(true);
    playRevealSound();
    buzz([18, 40, 28]);
    onReveal();
  }, [onReveal]);

  // Paint the foil (and size the flakes layer) at the panel's real size, sharp on high-DPI screens.
  useEffect(() => {
    const c = cover.current;
    const f = flakesCanvas.current;
    const el = box.current;
    if (!c || !f || !el) return;
    const paint = () => {
      if (done.current) return;
      const { width, height } = el.getBoundingClientRect();
      // Capped: a 3x screen would quadruple the pixels sampled for no visible gain.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(width * dpr));
      const h = Math.max(1, Math.round(height * dpr));
      f.width = Math.round((width + PAD * 2) * dpr);
      f.height = Math.round((height + PAD + FALL) * dpr);
      f.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (c.width === w && c.height === h) return;
      // Already scratched (the panel changed size, e.g. a font loaded):
      // keep what was scratched off instead of painting a fresh foil.
      let kept: HTMLCanvasElement | null = null;
      if (moves.current > 0) {
        kept = document.createElement('canvas');
        kept.width = c.width;
        kept.height = c.height;
        kept.getContext('2d')?.drawImage(c, 0, 0);
      }
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (kept) ctx.drawImage(kept, 0, 0, width, height);
      else paintCover(ctx, width, height, palette, design.length * 31);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    return () => ro.disconnect();
  }, [palette, design]);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function scratch(to: { x: number; y: number }) {
    const ctx = cover.current?.getContext('2d');
    if (!ctx || done.current) return;
    if (!started) setStarted(true);
    ctx.globalCompositeOperation = 'destination-out';
    // paintCover leaves a faint sheen colour set: scratch with a solid one.
    ctx.strokeStyle = '#000';
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = BRUSH * 2;
    const from = last.current ?? to;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    last.current = to;
    spawnFlakes({ x: to.x + PAD, y: to.y + PAD });
    moves.current++;
    if (moves.current % 9 === 0) buzz(4);
    if (moves.current % 6 === 0 && clearedShare(cover.current) >= REVEAL_AT) reveal();
  }

  function endStroke() {
    last.current = null;
    unlockSound();
    if (clearedShare(cover.current) >= REVEAL_AT) reveal();
  }

  const light = palette.ink === 'light';
  return (
    <div ref={box} className={cn('relative', className)}>
      <div aria-hidden={!revealed} inert={!revealed}>
        {children}
      </div>

      <canvas
        ref={cover}
        aria-hidden
        className={cn(
          'absolute inset-0 size-full cursor-grab touch-none rounded-[inherit] transition-opacity duration-500 active:cursor-grabbing motion-reduce:transition-none',
          revealed && 'pointer-events-none opacity-0',
        )}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          unlockSound();
          last.current = null;
          scratch(point(e));
        }}
        onPointerMove={(e) => {
          if (e.buttons === 0 && e.pointerType === 'mouse') return;
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          scratch(point(e));
        }}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
      />
      <canvas
        ref={flakesCanvas}
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          left: -PAD,
          top: -PAD,
          width: `calc(100% + ${PAD * 2}px)`,
          height: `calc(100% + ${PAD + FALL}px)`,
        }}
      />

      {/* The label on the foil: goes away at the first scratch. */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 flex items-center justify-center gap-2 transition-opacity duration-300',
          light ? 'text-white' : 'text-[#2b2113]',
          started && 'opacity-0',
        )}
      >
        <Coins className="size-5 drop-shadow-sm" />
        <span className="text-sm font-bold tracking-[0.14em] uppercase drop-shadow-sm">
          {label}
        </span>
        <Pointer className="animate-scratch-hint absolute top-1/2 left-1/2 size-6 drop-shadow-md motion-reduce:animate-none" />
      </div>

      <p aria-live="polite" className="sr-only">
        {revealed ? 'Revealed. Your coupon code is shown.' : ''}
      </p>
      {!revealed && (
        <button
          type="button"
          onClick={reveal}
          className="focus:rounded-control focus:bg-ink sr-only focus:not-sr-only focus:absolute focus:inset-1 focus:z-10 focus:px-3 focus:text-sm focus:font-semibold focus:text-white"
        >
          Reveal the code
        </button>
      )}
    </div>
  );
}
