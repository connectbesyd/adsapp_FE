'use client';

import { type FeedItem } from '@adsapp/shared';
import { Button, Card } from '@adsapp/ui';
import Link from 'next/link';
import { SeeAll } from '@/components/see-all';
import { When } from '@/components/when';
import { CouponArt } from '@/features/coupons/coupon-art';
import { minBillNote } from '@/features/coupons/min-bill';
import { distance, endsIn, haversine } from '@/lib/format';
import { useBrowseLocation } from '@/lib/location';
import { useUserSession } from '@/lib/session';
import { useWallet } from '@/queries/account';
import { useClaimCoupon } from '@/queries/actions';
import { useNearbyCoupons } from '@/queries/browse';
import { RailColumn } from './rail-column';

const SHOWN = 5;

/**
 * Right column on laptops for the coupon wallet and "Shops near you" (owner, 30 Dec 2026): the nearest coupons this
 * customer can still get. One per person, so those already in the wallet (used ones too) and
 * those of their own shop are left out. No column at all when there is nothing to show, so the
 * page stays centred.
 */
export function CouponsRail() {
  const session = useUserSession();
  const { location, radiusKm } = useBrowseLocation();
  const nearby = useNearbyCoupons(location, radiusKm);
  // The wallet page asks for these too (its Active and Used tabs), so it shares them.
  const active = useWallet('active');
  const used = useWallet('redeemed');
  const { claim, claimingId } = useClaimCoupon();

  if (!location) return null;
  // Not before the wallet is known: a coupon they have would show, then jump away. A wallet that
  // fails to load doesn't hold the list back; the server refuses a second one anyway.
  const walletLoading = session.status === 'authenticated' && (active.isPending || used.isPending);
  if (nearby.isPending || walletLoading)
    return (
      <RailColumn>
        <Card className="bg-skeleton h-72 animate-pulse" />
      </RailColumn>
    );

  const mine = new Set(
    [...(active.data?.coupons ?? []), ...(used.data?.coupons ?? [])].map((c) => c.offer.id),
  );
  const coupons = (nearby.data ?? [])
    .filter((c) => !c.ownShop && !mine.has(c.offer.id))
    .slice(0, SHOWN);
  if (coupons.length === 0) return null;

  return (
    <RailColumn>
      <Card className="p-[18px]">
        <h2 className="mb-2 text-base font-semibold">Coupons near you</h2>
        <ul className="flex flex-col">
          {coupons.map((item) => (
            <NearbyCoupon
              key={item.offer.id}
              item={item}
              distanceM={haversine(location, item.shop.location)}
              claiming={claimingId === item.coupon?.id}
              onGet={() =>
                item.coupon &&
                claim({ couponId: item.coupon.id, offerId: item.offer.id, shopId: item.shop.id })
              }
            />
          ))}
        </ul>
        <SeeAll href="/?type=coupons" what="coupons near you" />
      </Card>
    </RailColumn>
  );
}

/** The coupon in its own design; its title, shop, distance and end date; and "Get". */
function NearbyCoupon({
  item: { offer, shop },
  distanceM,
  claiming,
  onGet,
}: {
  item: FeedItem;
  distanceM: number;
  claiming: boolean;
  onGet: () => void;
}) {
  const href = `/s/${shop.slug}/offers/${offer.id}`;
  const minBill = minBillNote(offer.minBill, offer.title);
  return (
    <li className="flex gap-3 py-2.5">
      {/* The title beside it is the same link, so the picture is skipped by the keyboard. */}
      <Link href={href} tabIndex={-1} aria-hidden className="shrink-0">
        <CouponArt
          size="mini"
          design={offer.couponDesign}
          discountLabel={offer.discountLabel}
          className="w-[72px] sm:w-[72px]"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Link
          href={href}
          className="line-clamp-2 text-sm leading-snug font-semibold break-words hover:underline"
        >
          {offer.title}
        </Link>
        <p className="text-muted flex min-w-0 text-xs">
          <span className="truncate">{shop.name}</span>
          <span className="shrink-0 whitespace-pre"> · {distance(distanceM)}</span>
        </p>
        {minBill && <p className="text-muted text-xs">{minBill}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="text-muted min-w-0 truncate text-xs">
            <When>{endsIn(offer.validTo)}</When>
          </span>
          <Button
            size="sm"
            variant="soft"
            loading={claiming}
            aria-label={`Get coupon: ${offer.title}`}
            onClick={onGet}
          >
            Get
          </Button>
        </div>
      </div>
    </li>
  );
}
