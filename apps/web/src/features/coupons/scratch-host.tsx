'use client';

import { Button, Sheet } from '@adsapp/ui';
import { CheckCircle2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CouponPrize } from './coupon-prize';
import { CouponDispenser } from './coupon-dispenser';
import { closeScratch, markScratched, useScratchCurrent } from './scratch-store';

/**
 * The scratch sheet that opens after "Get coupon" succeeds (U-14): a
 * dispenser prints the coupon as a ticket in its design, with the code under
 * a scratch-off strip.
 * Scratch it to see the code; confetti on reveal. Mounted once in Providers.
 */
export function ScratchHost() {
  const coupon = useScratchCurrent();
  const router = useRouter();
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const revealed = coupon != null && revealedId === coupon.claimId;

  return (
    <Sheet
      open={coupon !== null}
      onClose={closeScratch}
      title={
        revealed
          ? `You got ${coupon?.offer.discountLabel ?? 'a coupon'}!`
          : 'You won a scratch card!'
      }
      description={revealed ? undefined : coupon ? `From ${coupon.shop.name}` : undefined}
      size="sm"
    >
      {coupon && (
        <div className="flex flex-col gap-4 pt-1 pb-1">
          <CouponDispenser
            key={coupon.claimId}
            design={coupon.offer.couponDesign}
            revealed={revealed}
            className="mx-auto w-full max-w-[340px]"
          >
            <CouponPrize
              design={coupon.offer.couponDesign}
              serialSeed={coupon.claimId}
              discountLabel={coupon.offer.discountLabel}
              title={coupon.offer.title}
              shopName={coupon.shop.name}
              code={coupon.code}
              expiresAt={coupon.expiresAt}
              scratch={{
                onReveal: () => {
                  markScratched(coupon.claimId);
                  setRevealedId(coupon.claimId);
                },
              }}
            />
          </CouponDispenser>
          {revealed ? (
            <p className="text-muted flex items-center justify-center gap-1.5 text-center text-sm">
              <CheckCircle2 className="text-success size-4 shrink-0" aria-hidden />
              Saved in your wallet
            </p>
          ) : (
            <p className="text-muted text-center text-sm [@media(max-height:720px)]:hidden">
              Scratch the strip to see your code.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={closeScratch}>
              {revealed ? 'Done' : 'Later'}
            </Button>
            <Button
              onClick={() => {
                closeScratch();
                router.push('/wallet');
              }}
            >
              Open wallet
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
