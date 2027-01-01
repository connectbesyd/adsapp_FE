'use client';

import { Button, cn, Sheet } from '@adsapp/ui';
import { Check } from 'lucide-react';
import { CalendarDays } from '@/components/solid-icons';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { date } from '@/lib/format';
import { burstConfetti } from './confetti';
import { CouponPrize } from './coupon-prize';
import { minBillNote } from './min-bill';
import { COVERS } from './scratch-cover';
import { type ScratchHandle } from './scratch-panel';
import { closeScratch, markScratched, useScratchCurrent } from './scratch-store';

/**
 * The sheet that opens after "Get coupon" succeeds (U-14, design of 19 Dec
 * 2026): the coupon card with its code panel under a grey scratch-off foil.
 * Scratch it, or tap "Scratch now"; the card pops with confetti and the sheet
 * offers the wallet. Loaded by scratch-host.tsx.
 */
export function ScratchSheet() {
  const coupon = useScratchCurrent();
  const router = useRouter();
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const revealed = coupon != null && revealedId === coupon.claimId;
  const card = useRef<HTMLDivElement>(null);
  const scratchRef = useRef<ScratchHandle>(null);
  const confetti = (COVERS[coupon?.offer.couponDesign ?? 'classic'] ?? COVERS.classic).confetti;

  // Confetti bursting up from the card's two bottom corners.
  useEffect(() => {
    const el = card.current;
    if (!revealed || !el) return;
    const r = el.getBoundingClientRect();
    const y = r.bottom - 12;
    burstConfetti(
      [
        { x: r.left + 8, y, angle: 62, spread: 50, count: 85 },
        { x: r.right - 8, y, angle: 118, spread: 50, count: 85 },
      ],
      confetti,
    );
  }, [revealed, confetti]);

  return (
    <Sheet
      open={coupon !== null}
      onClose={closeScratch}
      title={revealed ? 'Here’s your coupon!' : 'You won a scratch card!'}
      description={coupon ? `From ${coupon.shop.name}` : undefined}
      size="sm"
    >
      {coupon && (
        <div className="flex flex-col gap-4 pt-1 pb-1">
          <div
            ref={card}
            className={cn(
              'relative overflow-hidden rounded-[20px]',
              revealed && 'animate-reveal-pop motion-reduce:animate-none',
            )}
          >
            <CouponPrize
              key={coupon.claimId}
              design={coupon.offer.couponDesign}
              discountLabel={coupon.offer.discountLabel}
              title={coupon.offer.title}
              code={coupon.code}
              qrToken={coupon.qrToken}
              scratchRef={scratchRef}
              onReveal={() => {
                markScratched(coupon.claimId);
                setRevealedId(coupon.claimId);
              }}
            />
            {revealed && (
              <span
                aria-hidden
                className="animate-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent motion-reduce:hidden"
              />
            )}
          </div>

          <p className="text-muted flex items-center gap-2 text-sm">
            <CalendarDays className="size-4 shrink-0" aria-hidden />
            {[
              `Use by ${date(coupon.expiresAt)}`,
              minBillNote(coupon.offer.minBill, coupon.offer.title),
              'One per customer',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>

          {revealed ? (
            <>
              <p className="bg-success-soft text-success rounded-control flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold">
                <Check className="size-4 shrink-0" aria-hidden strokeWidth={2.5} />
                Saved to your wallet
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" size="lg" onClick={closeScratch}>
                  Done
                </Button>
                <Button
                  size="lg"
                  onClick={() => {
                    closeScratch();
                    router.push('/wallet');
                  }}
                >
                  Open wallet
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-1">
              <Button size="lg" onClick={() => scratchRef.current?.scratchAll()}>
                Scratch now
              </Button>
              <Button variant="ghost" onClick={closeScratch} className="text-muted">
                Save for later
              </Button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
