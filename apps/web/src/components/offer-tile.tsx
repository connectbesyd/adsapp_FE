'use client';

import { type PublicOffer } from '@adsapp/shared';
import { Badge, Button, Img } from '@adsapp/ui';
import { Check, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { endsIn, plural } from '@/lib/format';
import { CouponArt } from '@/features/coupons/coupon-art';
import { useLike, useSave } from '@/queries/actions';
import { LikeButton } from './like-button';
import { PremiumBadge } from './premium-badge';
import { SaveButton } from './save-button';

/** Compact offer row for the shop page (U-08); like (U-29), bookmark (U-39) and Get coupon along the bottom. */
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
  const like = useLike('offers', offer.id, { liked: offer.liked, likeCount: offer.likeCount });
  const save = useSave('offers', offer.id, offer.saved);
  return (
    <article className="rounded-card border-line flex gap-3.5 border p-3">
      {/* Same place as the title link below: kept out of the tab order and screen readers (it has no text). */}
      <Link href={href} tabIndex={-1} aria-hidden className="shrink-0">
        {offer.kind === 'coupon' ? (
          <CouponArt size="mini" design={offer.couponDesign} discountLabel={offer.discountLabel} />
        ) : offer.poster ? (
          <Img
            src={offer.poster.sizes.sm}
            alt=""
            className="aspect-[4/5] w-24 rounded-[8px] object-cover sm:w-28"
            loading="lazy"
          />
        ) : (
          <span className="bg-canvas text-muted flex aspect-[4/5] w-24 items-center justify-center rounded-[8px] sm:w-28">
            <TicketPercent className="size-7" aria-hidden />
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="solid">{offer.discountLabel}</Badge>
          {offer.premium && <PremiumBadge />}
          <span className="text-muted text-sm" suppressHydrationWarning>
            {endsIn(offer.validTo)}
          </span>
        </div>
        <Link href={href} className="line-clamp-2 leading-snug font-semibold hover:underline">
          {offer.title}
        </Link>
        {offer.coupon && (
          <span className="text-primary-ink text-sm">
            {plural(offer.coupon.remaining, 'coupon')} left
          </span>
        )}
        {/* All the tile's buttons sit at the bottom: like, save, then a coupon's "Get coupon". */}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <LikeButton
            liked={like.liked}
            likeCount={like.likeCount}
            onToggle={like.toggle}
            className="-ml-2"
          />
          {offer.kind === 'offer' && (
            <SaveButton what="offer" saved={save.saved} onToggle={save.toggle} className="-ml-2" />
          )}
          {offer.coupon &&
            (offer.coupon.claimed ? (
              <Link
                href="/wallet"
                className="bg-success-soft text-success ml-auto inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold pointer-coarse:h-11"
              >
                <Check className="size-4" aria-hidden /> In your wallet
              </Link>
            ) : (
              <Button
                size="sm"
                className="ml-auto"
                loading={claiming}
                onClick={() => onGetCoupon(offer)}
              >
                Get coupon
              </Button>
            ))}
        </div>
      </div>
    </article>
  );
}
