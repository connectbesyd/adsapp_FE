'use client';

import { type OfferPage } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, IconButton } from '@adsapp/ui';
import { CalendarClock, Check, ChevronRight, Flag, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { PhotoFrame } from '@/components/offer-card';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { date, distance, endsIn, haversine } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';

/** A shared offer link (U-19): photo, discount, terms, dates, coupon (U-14), shop. */
export function OfferView({
  offer,
  claiming,
  onGetCoupon,
  onReport,
}: {
  offer: OfferPage;
  claiming: boolean;
  onGetCoupon: () => void;
  onReport: () => void;
}) {
  const { location } = useBrowseLocation();
  const { shop, coupon } = offer;
  const d = location && shop.location ? haversine(location, shop.location) : null;
  const path = `/s/${shop.slug}/offers/${offer.id}`;

  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      <Card className="flex flex-col gap-4 p-4 sm:p-[18px]">
        <Link href={`/s/${shop.slug}`} className="flex items-center gap-3 rounded-control hover:bg-subtle">
          <Avatar src={shop.logo?.sizes.sm} name={shop.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-semibold">{shop.name}</p>
            <p className="text-sm text-muted">
              {d != null && `${distance(d)} · `}
              <span className={shop.isOpenNow ? 'text-success' : 'text-danger'}>{shop.isOpenNow ? 'Open now' : 'Closed'}</span>
            </p>
          </div>
          <ChevronRight className="size-5 text-muted" aria-hidden />
        </Link>

        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <PhotoFrame photos={offer.poster ? [offer.poster] : []} alt={offer.title} className="self-start" />
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Badge tone="solid" className="h-7 self-start px-3 text-sm">
                {offer.discountLabel}
              </Badge>
              <h1 className="text-2xl leading-snug font-semibold">{offer.title}</h1>
              <p className="flex items-center gap-2 text-[15px] text-muted">
                <CalendarClock className="size-4" aria-hidden />
                {date(offer.validFrom, false)} – {date(offer.validTo)} · <When>{endsIn(offer.validTo)}</When>
              </p>
            </div>

            {coupon && (
              <div className="flex flex-col gap-3 rounded-card bg-primary-soft p-4">
                <p className="flex items-center gap-2 font-semibold text-primary-ink">
                  <TicketPercent className="size-5" aria-hidden />
                  Coupon · {coupon.remaining} left · use by {date(coupon.expiresAt, false)}
                </p>
                {coupon.claimed ? (
                  <Link href="/wallet" className="flex h-12 items-center justify-center gap-2 rounded-control bg-success-soft font-semibold text-success">
                    <Check className="size-5" aria-hidden /> In your wallet — show it at the shop
                  </Link>
                ) : (
                  <Button size="lg" block loading={claiming} disabled={coupon.remaining <= 0} onClick={onGetCoupon}>
                    {coupon.remaining <= 0 ? 'All coupons claimed' : 'Get coupon'}
                  </Button>
                )}
                <p className="text-sm text-primary-ink/90">One per person. Show the code or QR at the counter.</p>
              </div>
            )}

            {offer.items.length > 0 && (
              <section className="flex flex-col gap-1.5">
                <h2 className="font-semibold">Applies to</h2>
                <ul className="flex flex-wrap gap-2">
                  {offer.items.map((i) => (
                    <li key={i.id}>
                      <Badge tone="neutral" className="h-8 px-3 text-sm font-medium">
                        {i.name}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {offer.terms && (
              <section className="flex flex-col gap-1.5">
                <h2 className="font-semibold">Terms</h2>
                <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink">{offer.terms}</p>
              </section>
            )}

            <div className="mt-auto flex items-center gap-2.5">
              <ShareButton variant="button" title={offer.title} text={`${offer.discountLabel} at ${shop.name} on Adsapp`} path={path} />
              <IconButton label="Report this offer" className="ml-auto" onClick={onReport}>
                <Flag className="size-5" />
              </IconButton>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
