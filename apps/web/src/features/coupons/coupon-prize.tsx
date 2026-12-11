'use client';

import { type CouponDesign } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { date } from '@/lib/format';
import { COUPON_TEMPLATES } from './coupon-art';
import { ScratchPanel } from './scratch-panel';

/** The label band the dispenser prints first, per design (bars are always dark). */
const BAND: Record<CouponDesign, string> = {
  classic: '#ffd23f',
  festive: '#ffe08a',
  paper: '#efe2c8',
  gold: '#e7bd5c',
  neon: '#d4ff3a',
};

/** A stable number for the ticket from its claim id (not the code: that stays hidden). */
function serialOf(seed: string): string {
  let h = 2166136261;
  let out = '';
  for (let i = 0; out.length < 16; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i % Math.max(1, seed.length)), 16777619) >>> 0;
    out += String(h % 10);
  }
  return out.match(/.{4}/g)!.join('-');
}

/** A barcode drawn from the serial: one SVG, cheap on any phone. */
function Barcode({ serial }: { serial: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (const ch of serial.replace(/-/g, '') + serial.replace(/-/g, '')) {
    const d = Number(ch);
    const w = 1 + (d % 3);
    bars.push({ x, w });
    x += w + 1 + ((d >> 1) % 3);
  }
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${x} 30`}
      preserveAspectRatio="none"
      className="h-8 w-48 [@media(max-height:720px)]:h-6"
    >
      {bars.map((b) => (
        <rect key={b.x} x={b.x} width={b.w} height={30} fill="#15171c" />
      ))}
    </svg>
  );
}

/**
 * The coupon as a printed ticket (U-14), in the owner's template: a barcode
 * band (the end that comes out of the dispenser first), the offer, a tear
 * line and the code. With `scratch`, the code is under a scratch-off strip.
 * The bottom edge is scalloped by the dispenser's mask.
 */
export function CouponPrize({
  design = 'classic',
  serialSeed,
  discountLabel,
  title,
  shopName,
  code,
  expiresAt,
  scratch,
}: {
  design?: CouponDesign;
  /** The claim id: gives the ticket its barcode and number. */
  serialSeed: string;
  discountLabel: string;
  title: string;
  shopName: string;
  code: string;
  expiresAt: string;
  scratch?: { onReveal: () => void };
}) {
  const t = COUPON_TEMPLATES[design] ?? COUPON_TEMPLATES.classic;
  const Icon = t.icon;
  const serial = serialOf(serialSeed);
  const [copied, setCopied] = useState(false);

  const codeStrip = (
    <div className="text-ink bg-surface/95 relative flex h-[68px] w-full items-center gap-3 rounded-[14px] py-2.5 pr-2 pl-4 text-left shadow-sm">
      <div className="min-w-0 flex-1">
        <p className="text-muted text-xs">Your code · use by {date(expiresAt, false)}</p>
        <p className="truncate font-mono text-2xl font-bold tracking-[0.18em]">{code}</p>
      </div>
      <button
        type="button"
        aria-label={copied ? 'Code copied' : 'Copy the code'}
        onClick={() =>
          void navigator.clipboard
            ?.writeText(code)
            .then(() => {
              setCopied(true);
              toast.success('Code copied');
            })
            .catch(() => undefined)
        }
        className="bg-primary-soft text-primary-ink hover:bg-primary/15 flex size-11 shrink-0 items-center justify-center rounded-full"
      >
        {copied ? (
          <Check className="size-5" aria-hidden />
        ) : (
          <Copy className="size-5" aria-hidden />
        )}
      </button>
    </div>
  );

  return (
    <div style={t.rootStyle} className={cn('relative flex flex-col text-center', t.root)}>
      {t.decor && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {t.decor}
        </div>
      )}
      <div
        className="relative flex flex-col items-center gap-1 px-6 pt-9 pb-2.5 text-[#15171c]"
        style={{ background: BAND[design] }}
      >
        <Barcode serial={serial} />
        <p className="font-mono text-[11px] font-semibold tracking-[0.2em]">{serial}</p>
      </div>

      <div className="relative flex flex-col items-center gap-2 px-6 pt-5 pb-4 [@media(max-height:720px)]:gap-1 [@media(max-height:720px)]:pt-3 [@media(max-height:720px)]:pb-3">
        <p
          className={cn(
            'flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] uppercase opacity-90',
            t.text,
          )}
        >
          <Icon className="size-4" aria-hidden />
          {t.tag}
        </p>
        <p
          className={cn(
            'text-[clamp(2.25rem,12vw,3.5rem)] leading-none font-extrabold break-words [@media(max-height:720px)]:text-[clamp(2rem,9vw,2.75rem)]',
            t.discount,
          )}
          style={t.discountStyle}
        >
          {discountLabel}
        </p>
        <p
          className={cn(
            'line-clamp-2 border-b-2 border-current/40 pb-1 text-base leading-snug font-semibold',
            t.text,
          )}
        >
          {title}
        </p>
        <p className={cn('text-sm opacity-85', t.text)}>{shopName}</p>
      </div>

      <div className="relative px-5 pt-4 pb-7">
        <span
          aria-hidden
          className={cn('absolute inset-x-4 top-0 border-t-2 border-dashed', t.perforation)}
        />
        {scratch ? (
          <ScratchPanel
            design={design}
            onReveal={scratch.onReveal}
            className="w-full rounded-[14px]"
          >
            {codeStrip}
          </ScratchPanel>
        ) : (
          codeStrip
        )}
      </div>
    </div>
  );
}
