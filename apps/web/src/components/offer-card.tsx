'use client';

import { type FeedItem, type Media, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, cn, Img } from '@adsapp/ui';
import { Clock, MapPin, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { distance, endsIn, dateTime } from '@/lib/format';
import { ShareButton } from './share-button';
import { When } from './when';

/**
 * Instagram-style offer card (U-05). Photos sit in a 4:5 frame and swipe
 * when there are several (S-08: 1–3 photos once the API sends `images`;
 * today it sends one `poster`). The like heart (U-29) is added when the
 * likes API exists (PRD §7).
 */
export function OfferCard({
  item,
  distanceM,
  onGetCoupon,
  claiming,
}: {
  item: FeedItem;
  /** Exact distance worked out on the device; falls back to the feed's rounded one. */
  distanceM?: number;
  onGetCoupon?: (item: FeedItem) => void;
  claiming?: boolean;
}) {
  const { offer, coupon, shop } = item;
  const href = `/s/${shop.slug}/offers/${offer.id}`;
  const photos = offer.poster ? [offer.poster] : [];

  return (
    <article aria-label={`${offer.discountLabel}: ${offer.title}`}>
      <Card className="flex flex-col gap-3.5 p-4 sm:p-[18px]">
        <header className="flex items-center gap-3">
          <Link href={`/s/${shop.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar src={shop.logo?.sizes.sm} name={shop.name} size="md" />
            <div className="min-w-0">
              <p className="text-ink truncate text-[17px] font-semibold">{shop.name}</p>
              <p className="text-muted flex flex-wrap items-center gap-x-2 text-sm">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden />
                  {distance(distanceM ?? shop.distanceM)}
                </span>
                {offer.publishedAt && <span>· {dateTime(offer.publishedAt)}</span>}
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
            <h3 className="text-ink text-[16px] leading-snug">{offer.title}</h3>
          </div>
          <PhotoFrame photos={photos} alt={offer.title} />
        </Link>

        {coupon && (
          <div className="rounded-control bg-primary-soft/60 flex items-center justify-between gap-3 px-3.5 py-2.5">
            <p className="text-primary-ink flex items-center gap-2 text-sm">
              <TicketPercent className="size-4" aria-hidden />
              <span>
                <strong className="font-semibold">Coupon</strong> · {coupon.remaining} left
              </span>
            </p>
            <Button size="sm" loading={claiming} onClick={() => onGetCoupon?.(item)}>
              Get coupon
            </Button>
          </div>
        )}
      </Card>
    </article>
  );
}

/** 4:5 photo frame with swipe and dots when there is more than one photo. */
export function PhotoFrame({
  photos,
  alt,
  className,
}: {
  photos: Media[];
  alt: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  if (photos.length === 0) {
    return (
      <div
        className={cn(
          'rounded-card bg-canvas text-muted flex aspect-[4/5] w-full items-center justify-center',
          className,
        )}
      >
        <TicketPercent className="size-10" aria-hidden />
      </div>
    );
  }
  return (
    <div className={cn('rounded-card bg-canvas relative overflow-hidden', className)}>
      <div
        className="flex aspect-[4/5] w-full snap-x snap-mandatory scrollbar-none overflow-x-auto"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {photos.map((p, i) => (
          <img
            key={p.key}
            src={p.url}
            srcSet={imageSrcSet(p)}
            sizes="(min-width: 640px) 600px, 100vw"
            alt={photos.length > 1 ? `${alt} (${i + 1} of ${photos.length})` : alt}
            className="h-full w-full shrink-0 snap-center object-cover"
            loading="lazy"
          />
        ))}
      </div>
      {photos.length > 1 && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
          {photos.map((p, i) => (
            <span
              key={p.key}
              className={cn('size-1.5 rounded-full', i === index ? 'bg-white' : 'bg-white/50')}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function OfferCardSkeleton() {
  return (
    <Card className="flex flex-col gap-3.5 p-[18px]">
      <div className="flex items-center gap-3">
        <div className="size-12 animate-pulse rounded-full bg-[#e4e4e4]" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-4 w-1/3 animate-pulse rounded bg-[#e4e4e4]" />
          <div className="h-3 w-1/4 animate-pulse rounded bg-[#e4e4e4]" />
        </div>
      </div>
      <div className="h-4 w-3/4 animate-pulse rounded bg-[#e4e4e4]" />
      <div className="rounded-card aspect-[4/5] w-full animate-pulse bg-[#e4e4e4]" />
    </Card>
  );
}
