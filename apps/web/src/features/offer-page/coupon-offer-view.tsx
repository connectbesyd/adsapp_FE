'use client';

import { type OfferPage, imageSrcSet } from '@adsapp/shared';
import { Avatar, Button, Card, cn } from '@adsapp/ui';
import { Check, ChevronRight, Crown } from 'lucide-react';
import { CalendarDays, Clock, Flag, StorePlus } from '@/components/solid-icons';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { BackButton } from '@/components/back-button';
import { LikeButton } from '@/components/like-button';
import { ShareButton } from '@/components/share-button';
import { When } from '@/components/when';
import { CouponArt } from '@/features/coupons/coupon-art';
import { date, distance, endsIn, rupees } from '@/lib/format';
import { useFollow } from '@/queries/actions';

type Like = { liked: boolean; likeCount: number; toggle: () => void };

/** "16 – 31 Dec 2026" in one month, else "28 Dec – 3 Jan 2027". */
function dateRange(from: string, to: string): string {
  const [fd, fm] = date(from, false).split(' ');
  const [, tm] = date(to, false).split(' ');
  const sameYear = date(from).slice(-4) === date(to).slice(-4);
  return sameYear && fm === tm ? `${fd} – ${date(to)}` : `${date(from, false)} – ${date(to)}`;
}

/**
 * The terms as a ticked list: the minimum bill and the owner's lines (one per line or
 * sentence), then "One coupon per customer", then the use-by date. What the owner's lines
 * already say isn't said twice.
 */
export function termList(
  terms: string | null,
  useBy: string | null,
  minBill: number | null | undefined,
): string[] {
  const lines = (terms ?? '')
    .split(/\n|(?<=\.)\s+/)
    .map((t) => t.trim().replace(/\.$/, ''))
    .filter(Boolean);
  const least = minBill ? `Minimum bill ${rupees(minBill)}` : null;
  if (least && !lines.some((l) => l.toLowerCase() === least.toLowerCase())) lines.unshift(least);
  if (!lines.some((l) => /per (customer|person)/i.test(l))) lines.push('One coupon per customer');
  if (useBy) lines.push(`Use by ${date(useBy)}`);
  return lines;
}

/**
 * A coupon-only post's page (U-14, U-19; design of 19 Dec 2026): the shop
 * with Follow and View store; the coupon card beside its title, dates and the
 * claim box ("98 of 100 left" with a bar); Terms and How to redeem; then like,
 * share and report.
 */
export function CouponOfferView({
  offer,
  distanceM,
  like,
  claiming,
  onGetCoupon,
  onReport,
}: {
  offer: OfferPage;
  distanceM: number | null;
  like: Like;
  claiming: boolean;
  onGetCoupon: () => void;
  onReport: () => void;
}) {
  const { shop, coupon } = offer;
  const path = `/s/${shop.slug}/offers/${offer.id}`;
  const left = coupon ? Math.max(0, coupon.remaining) : 0;
  const share = coupon && coupon.limit > 0 ? Math.min(100, (left / coupon.limit) * 100) : 0;

  return (
    <Card className="flex flex-col gap-6 p-4 max-sm:-mx-3 max-sm:-mt-3 max-sm:rounded-none max-sm:border-0 max-sm:shadow-none sm:p-6">
      <div className="flex items-center gap-2">
        <BackButton fallback={`/s/${shop.slug}`} />
        {/* Plain under the mouse: no grey box on hover (27 Dec 2026). */}
        <Link
          href={`/s/${shop.slug}`}
          className="rounded-control flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3"
        >
          <Avatar
            src={shop.logo?.sizes.sm}
            srcSet={imageSrcSet(shop.logo)}
            name={shop.name}
            className="max-sm:size-10"
          />
          <div className="min-w-0 flex-1">
            {/* The whole name, on two lines if it must; the crown follows the last word. */}
            <p className="line-clamp-2 text-base leading-snug font-semibold break-words">
              {shop.name}
              {offer.premium && (
                <span
                  title="Premium"
                  className="ml-1 inline-flex size-5 items-center justify-center align-[-3px] text-amber-500 dark:text-amber-300"
                >
                  <Crown className="size-3.5" aria-label="Premium" />
                </span>
              )}
            </p>
            <p className="text-muted truncate text-sm">
              {distanceM != null && `${distance(distanceM)} away · `}
              <span className={shop.isOpenNow ? 'text-success' : 'text-danger'}>
                {shop.isOpenNow ? 'Open now' : 'Closed now'}
              </span>
            </p>
          </div>
        </Link>
        {!shop.ownShop && (
          <FollowButton shopId={shop.id} shopName={shop.name} following={shop.following} />
        )}
        <Link
          href={`/s/${shop.slug}`}
          className="text-primary-ink hover:bg-subtle rounded-control hidden shrink-0 items-center gap-1 px-2 py-1 text-sm font-semibold sm:flex"
        >
          View store <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-8">
        <CouponArt
          design={offer.couponDesign}
          discountLabel={offer.discountLabel}
          title={offer.title}
          shopName={shop.name}
          className="md:min-h-64"
        />

        <div className="flex flex-col gap-4">
          <h1 className="text-2xl leading-snug font-bold break-words sm:text-3xl">{offer.title}</h1>
          <p className="text-muted flex flex-wrap items-center gap-2 text-sm">
            <CalendarDays className="size-4" aria-hidden />
            {dateRange(offer.validFrom, offer.validTo)} ·
            <span className="text-warning font-semibold">
              <When>{endsIn(offer.validTo)}</When>
            </span>
          </p>

          {coupon && (
            <div className="rounded-card bg-primary-soft flex flex-col gap-3 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <p className="text-primary-ink font-semibold">
                  {left.toLocaleString('en-IN')} of {coupon.limit.toLocaleString('en-IN')} left
                </p>
                <p className="text-muted">One per person</p>
              </div>
              <div
                role="progressbar"
                aria-label="Coupons left"
                aria-valuemin={0}
                aria-valuemax={coupon.limit}
                aria-valuenow={left}
                className="bg-surface h-1.5 overflow-hidden rounded-full"
              >
                <div className="bg-primary h-full rounded-full" style={{ width: `${share}%` }} />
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
                  disabled={left <= 0}
                  onClick={onGetCoupon}
                >
                  {left <= 0 ? 'All coupons claimed' : 'Get coupon'}
                </Button>
              )}
              {!shop.isOpenNow && (
                <p className="rounded-control bg-warning-soft text-warning flex items-start gap-2 p-3 text-sm">
                  <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    Store is closed right now. Get the coupon today and redeem it when they open, by{' '}
                    {date(coupon.expiresAt, false)}.
                  </span>
                </p>
              )}
            </div>
          )}
        </div>

        <Box title="Terms">
          <ul className="flex flex-col gap-2 text-sm">
            {termList(offer.terms, coupon?.expiresAt ?? null, offer.minBill).map((t, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <Check className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
                <span className="break-words">{t}</span>
              </li>
            ))}
          </ul>
        </Box>

        {coupon && (
          <Box title="How to redeem">
            <ol className="flex flex-col gap-2 text-sm">
              {[
                'Tap Get coupon to save it',
                `Visit the store by ${date(coupon.expiresAt, false)}`,
                'Show the code or QR at the counter',
              ].map((step, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  <span className="bg-primary-soft text-primary-ink flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </Box>
        )}
      </div>

      <div className="border-line flex items-center gap-2.5 border-t pt-4">
        <LikeButton
          liked={like.liked}
          likeCount={like.likeCount}
          onToggle={like.toggle}
          variant="round"
        />
        <ShareButton
          variant="button"
          title={offer.title}
          text={`${offer.discountLabel} at ${shop.name} on Adsapp`}
          path={path}
          className="bg-canvas hover:bg-canvas-hover rounded-full border-0"
        />
        <button
          type="button"
          onClick={onReport}
          className="text-muted hover:text-ink rounded-control ml-auto flex items-center gap-1.5 px-2 py-2 text-sm font-medium"
        >
          <Flag className="size-4" aria-hidden /> Report
        </button>
      </div>
    </Card>
  );
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-line rounded-card flex flex-col gap-3 border p-4">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Outlined "Follow" / "Following" pill (U-12); guests log in first. */
function FollowButton({
  shopId,
  shopName,
  following,
}: {
  shopId: string;
  shopName: string;
  following: boolean | null;
}) {
  const { toggle, busyId } = useFollow();
  const [mine, setMine] = useState<boolean | null>(null);
  const on = mine ?? !!following;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Following ${shopName}. Tap to unfollow` : `Follow ${shopName}`}
      disabled={busyId === shopId}
      onClick={() => toggle(shopId, on, (s) => setMine(s.following))}
      className={cn(
        'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold transition-colors disabled:opacity-60 sm:h-10 sm:border sm:px-4',
        on
          ? 'border-line text-muted hover:bg-subtle'
          : 'border-primary text-primary-ink hover:bg-primary-soft max-sm:bg-primary-soft',
      )}
    >
      {on ? (
        <Check className="size-4" aria-hidden strokeWidth={2.5} />
      ) : (
        <StorePlus className="size-5" />
      )}
      {on ? 'Following' : 'Follow'}
    </button>
  );
}
