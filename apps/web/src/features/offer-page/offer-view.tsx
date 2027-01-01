'use client';

import { type OfferPage, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, IconButton } from '@adsapp/ui';
import { Check, ChevronRight } from 'lucide-react';
import { CalendarClock, Flag, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { LikeButton } from '@/components/like-button';
import { SaveButton } from '@/components/save-button';
import { offerPhotos, PhotoFrame } from '@/components/photo-frame';
import { OFFER_PAGE } from '@/lib/image-sizes';
import { PhotoViewer } from '@/components/photo-viewer';
import { useState } from 'react';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { date, distance, endsIn, haversine, rupees } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { orderItemsHref, orderItemsLink } from '@/features/shop-page/item-link';
import { CouponOfferView } from './coupon-offer-view';
import { useLike, useSave } from '@/queries/actions';
import { PremiumBadge } from '@/components/premium-badge';
import { BackButton } from '@/components/back-button';

/** A shared offer link (U-19): photos, like (U-29), discount, terms, dates, coupon (U-14), shop. */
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
  const like = useLike('offers', offer.id, { liked: offer.liked, likeCount: offer.likeCount });
  const save = useSave('offers', offer.id, offer.saved);
  const [viewing, setViewing] = useState<number | null>(null);

  if (offer.kind === 'coupon') {
    return (
      <CouponOfferView
        offer={offer}
        distanceM={d}
        like={like}
        claiming={claiming}
        onGetCoupon={onGetCoupon}
        onReport={onReport}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      <Card className="flex flex-col gap-4 p-4 sm:p-[18px]">
        <div className="flex items-center gap-2">
          <BackButton fallback={`/s/${shop.slug}`} />
          {/* Plain under the mouse: no grey box on hover (27 Dec 2026). */}
          <Link
            href={`/s/${shop.slug}`}
            className="rounded-control flex min-w-0 flex-1 items-center gap-3"
          >
            <Avatar src={shop.logo?.sizes.sm} srcSet={imageSrcSet(shop.logo)} name={shop.name} />
            <div className="min-w-0 flex-1">
              <p className="flex min-w-0 items-center gap-1 text-sm font-semibold">
                <span className="line-clamp-2 break-words">{shop.name}</span>
                {offer.premium && <PremiumBadge iconOnly />}
              </p>
              <p className="text-muted text-xs">
                {d != null && `${distance(d)} · `}
                <span className={shop.isOpenNow ? 'text-success' : 'text-danger'}>
                  {shop.isOpenNow ? 'Open now' : 'Closed'}
                </span>
              </p>
            </div>
            <ChevronRight className="text-muted size-5" aria-hidden />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <PhotoFrame
            photos={offerPhotos(offer)}
            shape={offer.photoShape}
            alt={offer.title}
            sizes={OFFER_PAGE}
            priority
            className="self-start"
            onTap={setViewing}
            onDoubleTap={like.like}
          />
          {viewing !== null && (
            <PhotoViewer
              photos={offerPhotos(offer)}
              start={viewing}
              alt={offer.title}
              link={orderItemsLink(shop.slug, offer.items)}
              onClose={() => setViewing(null)}
            />
          )}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="solid" className="h-7 px-3 text-sm">
                  {offer.discountLabel}
                </Badge>
              </div>
              <h1 className="text-xl leading-snug font-semibold sm:text-2xl">{offer.title}</h1>
              <p className="text-muted flex items-center gap-2 text-sm">
                <CalendarClock className="size-4" aria-hidden />
                {date(offer.validFrom, false)} – {date(offer.validTo)} ·{' '}
                <When>{endsIn(offer.validTo)}</When>
              </p>
            </div>

            {coupon && (
              <div className="rounded-card bg-primary-soft flex flex-col gap-3 p-4">
                <p className="text-primary-ink flex items-center gap-2 font-semibold">
                  <TicketPercent className="size-5" aria-hidden />
                  Coupon · {coupon.remaining} left · use by {date(coupon.expiresAt, false)}
                </p>
                {coupon.claimed ? (
                  <Link
                    href="/wallet"
                    className="rounded-control bg-success-soft text-success flex h-12 items-center justify-center gap-2 font-semibold"
                  >
                    <Check className="size-5" aria-hidden /> In your wallet — show it at the shop
                  </Link>
                ) : (
                  <Button
                    size="lg"
                    block
                    loading={claiming}
                    disabled={coupon.remaining <= 0}
                    onClick={onGetCoupon}
                  >
                    {coupon.remaining <= 0 ? 'All coupons claimed' : 'Get coupon'}
                  </Button>
                )}
                <p className="text-primary-ink/90 text-sm">
                  {offer.minBill ? `Minimum bill ${rupees(offer.minBill)}. ` : ''}One per person.
                  Show the code or QR at the counter.
                </p>
              </div>
            )}

            {offer.items.length > 0 && (
              <section className="flex flex-col gap-1.5">
                <h2 className="font-semibold">Applies to</h2>
                <ul className="flex flex-wrap gap-2">
                  {/* Each opens the shop's items at that item (22 Dec 2026). */}
                  {offer.items.map((i) => (
                    <li key={i.id}>
                      <Link
                        href={orderItemsHref(shop.slug, [i.id])}
                        className="rounded-full focus-visible:outline-2"
                      >
                        <Badge
                          tone="neutral"
                          className="hover:bg-canvas-hover h-8 px-3 text-sm font-medium"
                        >
                          {i.name}
                          <ChevronRight className="size-3.5" aria-hidden />
                        </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {offer.terms && (
              <section className="flex flex-col gap-1.5">
                <h2 className="font-semibold">Terms</h2>
                <p className="text-ink text-sm leading-relaxed whitespace-pre-line">
                  {offer.terms}
                </p>
              </section>
            )}

            <div className="mt-auto flex items-center gap-2.5">
              <LikeButton liked={like.liked} likeCount={like.likeCount} onToggle={like.toggle} />
              <SaveButton what="offer" saved={save.saved} onToggle={save.toggle} />
              <ShareButton
                variant="button"
                title={offer.title}
                text={`${offer.discountLabel} at ${shop.name} on Adsapp`}
                path={path}
              />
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
