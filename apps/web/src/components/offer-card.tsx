'use client';

import { type FeedItem } from '@adsapp/shared';
import { Avatar, Badge, Button, Card } from '@adsapp/ui';
import { Clock, MapPin, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CouponArt } from '@/features/coupons/coupon-art';
import { useLike, useSave } from '@/queries/actions';
import { LikeButton } from './like-button';
import { SaveButton } from './save-button';
import { offerPhotos, PhotoFrame } from './photo-frame';
import { ago, distance, endsIn } from '@/lib/format';
import { ShareButton } from './share-button';
import { When } from './when';

/**
 * Offer card (U-05): 1–3 posters as 4:5 tiles (one wide tile with a peek of
 * the next on phones, two side by side from `sm`; S-08), share at the top
 * right, and an action row under the photo with the heart and like count
 * (U-29; double-tap the photo to like too), the bookmark (U-39) and "Get coupon" (UX P1-2). Tap
 * the photo or title to open the offer.
 * A coupon-only post has no photos: the app draws its coupon card instead.
 */
export function OfferCard({
  item,
  distanceM,
  onGetCoupon,
  claiming,
  priority,
}: {
  item: FeedItem;
  /** The first card in a feed: its poster is the page's largest paint, so it loads first (UX P2-8). */
  priority?: boolean;
  /** Exact distance worked out on the device; falls back to the feed's rounded one. */
  distanceM?: number;
  onGetCoupon?: (item: FeedItem) => void;
  claiming?: boolean;
}) {
  const { offer, coupon, shop } = item;
  const href = `/s/${shop.slug}/offers/${offer.id}`;
  const photos = offerPhotos(offer);
  const router = useRouter();
  const like = useLike('offers', offer.id, { liked: item.liked, likeCount: offer.likeCount });
  const save = useSave('offers', offer.id, item.saved);

  return (
    <article aria-label={`${offer.discountLabel}: ${offer.title}`}>
      <Card className="flex flex-col gap-3.5 p-4 sm:p-[18px]">
        <header className="flex items-center gap-3">
          <Link href={`/s/${shop.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar src={shop.logo?.sizes.sm} name={shop.name} size="md" />
            <div className="min-w-0">
              <p className="text-ink line-clamp-1 text-[17px] font-semibold break-words">{shop.name}</p>
              <p className="text-muted flex flex-wrap items-center text-sm">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <MapPin className="size-3.5" aria-hidden />
                  {distance(distanceM ?? shop.distanceM)}
                </span>
                {offer.publishedAt && (
                  <span className="whitespace-nowrap before:mx-1 before:content-['·']">
                    <When>{ago(offer.publishedAt)}</When>
                  </span>
                )}
              </p>
            </div>
          </Link>
          <ShareButton
            title={offer.title}
            text={`${offer.discountLabel} at ${shop.name} on Adsapp`}
            path={href}
          />
        </header>

        <Link href={href} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="solid">{offer.discountLabel}</Badge>
              <span className="text-muted inline-flex items-center gap-1 text-sm">
                <Clock className="size-3.5" aria-hidden />
                <When>{endsIn(offer.validTo)}</When>
              </span>
            </div>
            <h3 className="text-ink line-clamp-2 text-[16px] leading-snug break-words">{offer.title}</h3>
          </div>
        </Link>
        {offer.kind === 'coupon' ? (
          <Link href={href} tabIndex={-1}>
            <CouponArt
              design={offer.couponDesign}
              discountLabel={offer.discountLabel}
              title={offer.title}
              shopName={shop.name}
            />
          </Link>
        ) : (
          <PhotoFrame
            layout="tiles"
            photos={photos}
            alt={offer.title}
            onTap={() => router.push(href)}
            onDoubleTap={like.like}
            priority={priority}
          />
        )}

        <footer className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <LikeButton liked={like.liked} likeCount={like.likeCount} onToggle={like.toggle} variant="round" />
            {offer.kind === 'offer' && (
              <SaveButton what="offer" saved={save.saved} onToggle={save.toggle} variant="round" />
            )}
          </div>
          {coupon && (
            <div className="flex min-w-0 items-center gap-2.5">
              <p className="text-primary-ink flex items-center gap-1.5 text-sm whitespace-nowrap">
                <TicketPercent className="size-4" aria-hidden />
                <span>
                  <span className="sr-only">Coupon · </span>
                  {coupon.remaining} left
                </span>
              </p>
              <Button size="sm" loading={claiming} onClick={() => onGetCoupon?.(item)}>
                Get coupon
              </Button>
            </div>
          )}
        </footer>
      </Card>
    </article>
  );
}

export function OfferCardSkeleton() {
  return (
    <Card className="flex flex-col gap-3.5 p-[18px]">
      <div className="flex items-center gap-3">
        <div className="size-12 animate-pulse rounded-full bg-skeleton" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-4 w-1/3 animate-pulse rounded bg-skeleton" />
          <div className="h-3 w-1/4 animate-pulse rounded bg-skeleton" />
        </div>
      </div>
      <div className="h-4 w-3/4 animate-pulse rounded bg-skeleton" />
      <div className="flex gap-3 overflow-hidden">
        <div className="rounded-card aspect-[4/5] w-[78%] shrink-0 animate-pulse bg-skeleton sm:w-[calc((100%-12px)/2)]" />
        <div className="rounded-card aspect-[4/5] w-[78%] shrink-0 animate-pulse bg-skeleton sm:w-[calc((100%-12px)/2)]" />
      </div>
    </Card>
  );
}
