'use client';

import { type OfferPage, imageSrcSet } from '@adsapp/shared';
import { Avatar, Badge, Button, Card, IconButton } from '@adsapp/ui';
import { CalendarClock, Check, ChevronRight, Clock, Flag, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import { LikeButton } from '@/components/like-button';
import { SaveButton } from '@/components/save-button';
import { offerPhotos, PhotoFrame } from '@/components/photo-frame';
import { OFFER_PAGE } from '@/lib/image-sizes';
import { PhotoViewer } from '@/components/photo-viewer';
import { useState } from 'react';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { date, distance, endsIn, haversine } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { CouponArt } from '@/features/coupons/coupon-art';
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
    const termLines = (offer.terms ?? '')
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean);
    return (
      <div className="flex flex-col gap-4 sm:gap-8">
        <Card className="flex flex-col gap-6 p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <BackButton fallback={`/s/${shop.slug}`} />
            <Link
              href={`/s/${shop.slug}`}
              className="rounded-control hover:bg-subtle flex min-w-0 flex-1 items-center gap-3"
            >
              <Avatar src={shop.logo?.sizes.sm} srcSet={imageSrcSet(shop.logo)} name={shop.name} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-base font-semibold break-words">{shop.name}</p>
                <p className="text-muted text-sm">
                  {d != null && `${distance(d)} away · `}
                  <span className={shop.isOpenNow ? 'text-success' : 'text-danger'}>
                    {shop.isOpenNow ? 'Open now' : 'Closed now'}
                  </span>
                </p>
              </div>
            </Link>
            <Link
              href={`/s/${shop.slug}`}
              className="text-primary-ink hover:bg-subtle rounded-control flex shrink-0 items-center gap-1 px-2 py-1 text-sm font-semibold"
            >
              View store <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-8">
            <div className="flex flex-col gap-5">
              <CouponArt
                design={offer.couponDesign}
                discountLabel={offer.discountLabel}
                title={offer.title}
                shopName={shop.name}
                className="md:min-h-64"
              />
              {termLines.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h2 className="font-semibold">Terms</h2>
                  <ul className="text-ink/80 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                    {termLines.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </section>
              )}
              <div className="border-line flex items-center gap-2.5 border-t pt-4">
                <LikeButton liked={like.liked} likeCount={like.likeCount} onToggle={like.toggle} />
                <ShareButton
                  variant="button"
                  title={offer.title}
                  text={`${offer.discountLabel} at ${shop.name} on Adsapp`}
                  path={path}
                />
                <button
                  type="button"
                  onClick={onReport}
                  className="text-muted hover:text-ink rounded-control ml-auto flex items-center gap-1.5 px-2 py-2 text-sm font-medium"
                >
                  <Flag className="size-4" aria-hidden /> Report
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {offer.premium && <PremiumBadge className="h-7 self-start" />}
              <h1 className="text-2xl leading-snug font-bold sm:text-3xl">{offer.title}</h1>
              <p className="text-muted flex flex-wrap items-center gap-2 text-sm">
                <CalendarClock className="size-4" aria-hidden />
                {date(offer.validFrom, false)} – {date(offer.validTo)} ·{' '}
                <span className="text-warning font-semibold">
                  <When>{endsIn(offer.validTo)}</When>
                </span>
              </p>

              {coupon && (
                <div className="rounded-card bg-primary-soft flex flex-col gap-3 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <p className="text-primary-ink font-semibold">
                      {coupon.remaining} coupons left
                    </p>
                    <p className="text-muted">One per person</p>
                  </div>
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
                  {!shop.isOpenNow && (
                    <p className="rounded-control bg-warning-soft text-warning flex items-start gap-2 p-3 text-sm">
                      <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <span>
                        Store is closed right now. Get the coupon today and redeem it when they
                        open, by {date(coupon.expiresAt, false)}.
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      <Card className="flex flex-col gap-4 p-4 sm:p-[18px]">
        <div className="flex items-center gap-2">
          <BackButton fallback={`/s/${shop.slug}`} />
          <Link
            href={`/s/${shop.slug}`}
            className="rounded-control hover:bg-subtle flex min-w-0 flex-1 items-center gap-3"
          >
            <Avatar src={shop.logo?.sizes.sm} srcSet={imageSrcSet(shop.logo)} name={shop.name} />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-semibold break-words">{shop.name}</p>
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
              onClose={() => setViewing(null)}
            />
          )}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="solid" className="h-7 px-3 text-sm">
                  {offer.discountLabel}
                </Badge>
                {offer.premium && <PremiumBadge className="h-7" />}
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
                  One per person. Show the code or QR at the counter.
                </p>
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
