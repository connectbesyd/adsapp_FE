'use client';

import { type PublicOffer } from '@adsapp/shared';
import { Badge, Button, Img } from '@adsapp/ui';
import { Check, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { endsIn } from '@/lib/format';

/** Compact offer row for the shop page (U-08). */
export function OfferTile({
  offer,
  shopSlug,
  onGetCoupon,
  claiming,
}: {
  offer: PublicOffer;
  shopSlug: string;
  onGetCoupon: (offer: PublicOffer) => void;
  claiming?: boolean;
}) {
  const href = `/s/${shopSlug}/offers/${offer.id}`;
  return (
    <article className="flex gap-3.5 rounded-card border border-line p-3">
      <Link href={href} className="shrink-0">
        {offer.poster ? (
          <Img src={offer.poster.sizes.sm} alt="" className="aspect-[4/5] w-24 rounded-[8px] object-cover sm:w-28" loading="lazy" />
        ) : (
          <span className="flex aspect-[4/5] w-24 items-center justify-center rounded-[8px] bg-canvas text-muted sm:w-28">
            <TicketPercent className="size-7" aria-hidden />
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="solid">{offer.discountLabel}</Badge>
          <span className="text-sm text-muted" suppressHydrationWarning>{endsIn(offer.validTo)}</span>
        </div>
        <Link href={href} className="line-clamp-2 font-semibold leading-snug hover:underline">
          {offer.title}
        </Link>
        {offer.coupon && (
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-sm text-primary-ink">{offer.coupon.remaining} coupons left</span>
            {offer.coupon.claimed ? (
              <Link href="/wallet" className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-success-soft px-3 text-sm font-semibold text-success">
                <Check className="size-4" aria-hidden /> In your wallet
              </Link>
            ) : (
              <Button size="sm" loading={claiming} onClick={() => onGetCoupon(offer)}>
                Get coupon
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
