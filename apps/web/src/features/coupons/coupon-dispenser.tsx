'use client';

import { type CouponDesign } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { burstConfetti, prefersReducedMotion } from './confetti';
import { playPrintSound, useSoundOn } from './scratch-sound';
import { COVERS } from './scratch-cover';
import { SoundToggle } from './sound-toggle';

/** The torn-paper scallops along the ticket's bottom edge (one mask layer: works on old browsers too). */
const SCALLOP =
  'radial-gradient(circle 7px at 50% 100%, #0000 6.5px, #000 7px) 50% 0 / 18px 100% repeat-x';
const SCALLOP_MASK: CSSProperties = { mask: SCALLOP, WebkitMask: SCALLOP };

/**
 * The coupon dispenser in the scratch sheet (U-14): a slot opens and the
 * ticket (`children`, a CouponPrize) prints out of it in its design, in
 * printer-like jerks, with a printer sound. Its code strip can be scratched once printing is done.
 * When `revealed` turns true the ticket pops, a light sweeps across it and two
 * confetti bursts from its bottom corners. Transforms only, so it stays smooth on low-tier
 * phones; reduced motion shows the ticket already printed.
 */
export function CouponDispenser({
  design = 'classic',
  revealed,
  className,
  children,
}: {
  design?: CouponDesign;
  revealed: boolean;
  className?: string;
  children: ReactNode;
}) {
  const palette = COVERS[design] ?? COVERS.classic;
  const ticket = useRef<HTMLDivElement>(null);
  const [printed, setPrinted] = useState(prefersReducedMotion);
  const soundOn = useSoundOn();
  const stopPrint = useRef<(() => void) | null>(null);

  // The printer sound starts with the print (once); closing the sheet or muting stops it.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    stopPrint.current = playPrintSound();
    return () => stopPrint.current?.();
  }, []);
  useEffect(() => {
    if (!soundOn) stopPrint.current?.();
  }, [soundOn]);

  // Confetti bursting up from the ticket's two bottom corners.
  useEffect(() => {
    const el = ticket.current;
    if (!revealed || !el) return;
    const r = el.getBoundingClientRect();
    const y = r.bottom - 12;
    burstConfetti(
      [
        { x: r.left + 8, y, angle: 62, spread: 50, count: 85 },
        { x: r.right - 8, y, angle: 118, spread: 50, count: 85 },
      ],
      palette.confetti,
    );
  }, [revealed, palette.confetti]);

  return (
    <div className={cn('relative', className)}>
      {/* The machine: a brushed-metal plate with the slot. */}
      <div className="relative z-10 h-[76px] rounded-[22px] bg-gradient-to-b from-[#f7f8fb] via-[#dfe3ea] to-[#b8c0cc] shadow-[0_6px_14px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-2px_0_rgba(0,0,0,0.08)]">
        <span className="absolute top-4 left-5 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.22em] text-[#5b6472] uppercase">
          <span
            aria-hidden
            className={cn(
              'size-2 rounded-full',
              printed ? 'bg-success' : 'animate-led bg-[#ff9f1a] motion-reduce:animate-none',
            )}
          />
          {printed ? 'Your coupon' : 'Printing…'}
        </span>
        {!revealed && <SoundToggle light={false} className="absolute top-0 right-1" />}
        <span
          aria-hidden
          className="animate-slot-open absolute inset-x-3 top-[44px] h-3 rounded-full bg-[#1b1f27] shadow-[inset_0_2px_3px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.8)] motion-reduce:animate-none"
        />
      </div>

      {/* The paper path, clipped at the slot so the ticket comes out of it. */}
      <div className="relative -mt-[26px] overflow-hidden px-5 pb-5">
        <div
          className={cn(
            !printed && 'pointer-events-none',
            revealed && 'animate-reveal-pop motion-reduce:animate-none',
          )}
        >
          <div
            className={cn(!printed && 'animate-print will-change-transform')}
            onAnimationEnd={(e) => e.target === e.currentTarget && setPrinted(true)}
          >
            <div
              ref={ticket}
              className="relative overflow-hidden rounded-t-[6px]"
              style={SCALLOP_MASK}
            >
              {children}
              {/* Shade where the paper leaves the slot. */}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/30 to-transparent"
              />
              {revealed && (
                <span
                  aria-hidden
                  className="animate-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent motion-reduce:hidden"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
