'use client';

import { type CouponDesign } from '@adsapp/shared';
import { cn } from '@adsapp/ui';
import { Check, Copy } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { type Ref, useState } from 'react';
import { toast } from 'sonner';
import { COUPON_TEMPLATES } from './coupon-art';
import { type ScratchHandle, ScratchPanel } from './scratch-panel';

/** "₹100 off" → ["₹100", "off"], so the amount can be big and "off" smaller. */
function splitDiscount(label: string): [string, string | null] {
  const m = /^(.+?)\s+(off)$/i.exec(label.trim());
  return m ? [m[1]!, m[2]!] : [label, null];
}

/**
 * The coupon in the claim sheet (U-14, design of 19 Dec 2026): the offer on
 * top in the owner's template colours, a tear line with cut-out notches, and
 * below it a white panel with the QR (the shop scans it), the code and a copy
 * button. With `onReveal`, that panel is under a grey striped foil (scratchable;
 * `scratchRef` lets a button scratch it off).
 * The notches are painted in `bg-surface`, the sheet's colour.
 */
export function CouponPrize({
  design = 'classic',
  discountLabel,
  title,
  code,
  qrToken,
  onReveal,
  scratchRef,
}: {
  design?: CouponDesign;
  discountLabel: string;
  title: string;
  code: string;
  qrToken: string;
  /** Put the code under a scratch-off foil; runs once it's revealed. */
  onReveal?: () => void;
  scratchRef?: Ref<ScratchHandle>;
}) {
  const t = COUPON_TEMPLATES[design] ?? COUPON_TEMPLATES.classic;
  const Icon = t.icon;
  const [amount, suffix] = splitDiscount(discountLabel);
  const [copied, setCopied] = useState(false);

  const codePanel = (
    <div className="flex items-center gap-4 rounded-[14px] bg-white p-3 text-left text-[#101322] shadow-sm">
      <QRCodeSVG
        value={qrToken}
        size={88}
        level="M"
        marginSize={0}
        bgColor="#ffffff"
        fgColor="#101322"
        role="img"
        aria-label={`QR for coupon ${code}`}
        className="size-[88px] shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <p className="text-sm text-[#5b6472]">Your code</p>
        <p className="w-full truncate font-mono text-2xl leading-tight font-bold tracking-[0.12em]">
          {code}
        </p>
        <button
          type="button"
          onClick={() =>
            void navigator.clipboard
              ?.writeText(code)
              .then(() => {
                setCopied(true);
                toast.success('Code copied');
              })
              .catch(() => undefined)
          }
          className="mt-1 flex h-9 items-center gap-1.5 rounded-full border border-[#3862fd]/25 bg-[#e0e7fd] px-3.5 text-sm font-semibold text-[#2f55e4] hover:bg-[#d1dbfb]"
        >
          {copied ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
          {copied ? 'Copied' : 'Copy code'}
        </button>
      </div>
    </div>
  );

  return (
    <div
      style={t.rootStyle}
      className={cn('relative overflow-hidden rounded-[20px] text-left shadow-sm', t.root)}
    >
      {t.decor && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {t.decor}
        </div>
      )}

      <div className={cn('relative flex flex-col gap-2 px-5 pt-5 pb-5', t.text)}>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-4" aria-hidden />
          {t.tag}
        </p>
        <p className="flex flex-wrap items-baseline gap-x-2 break-words">
          <span
            className={cn(
              'text-[clamp(2.5rem,13vw,3.5rem)] leading-none font-extrabold',
              t.discount,
            )}
            style={t.discountStyle}
          >
            {amount}
          </span>
          {suffix && (
            <span className={cn('text-2xl font-bold', t.discount)} style={t.discountStyle}>
              {suffix}
            </span>
          )}
        </p>
        <p className="line-clamp-2 text-base leading-snug font-medium opacity-95">{title}</p>
      </div>

      {/* The tear line, with a notch cut out at each end. */}
      <div aria-hidden className="relative h-0">
        <span className={cn('absolute inset-x-5 top-0 border-t-2 border-dashed', t.perforation)} />
        <span className="bg-surface absolute top-0 -left-3 size-6 -translate-y-1/2 rounded-full" />
        <span className="bg-surface absolute top-0 -right-3 size-6 -translate-y-1/2 rounded-full" />
      </div>

      <div className="relative p-4">
        {onReveal ? (
          <ScratchPanel
            ref={scratchRef}
            design={design}
            foil="plain"
            label="Scratch to reveal your code"
            onReveal={onReveal}
            className="rounded-[14px]"
          >
            {codePanel}
          </ScratchPanel>
        ) : (
          codePanel
        )}
      </div>
    </div>
  );
}
