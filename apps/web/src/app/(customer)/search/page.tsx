'use client';

import { Skeleton } from '@adsapp/ui';
import { useSearchParams } from 'next/navigation';
import { SearchView } from '@/features/search/search-view';
import { useBrowseLocation } from '@/lib/location';
import { useClaimCoupon } from '@/queries/actions';
import { useFeed, useShopList } from '@/queries/browse';

const ALL = { type: 'all' as const, category: null, openNow: false, appointments: false, delivery: false, sort: 'popular' as const };

/** Search (U-07): the feed and the shops list with `q`. */
export default function SearchPage() {
  const q = useSearchParams().get('q') ?? '';
  const { location, radiusKm, ready } = useBrowseLocation();
  const offers = useFeed(location, radiusKm, ALL, q);
  const shops = useShopList(location, radiusKm, {}, q);
  const { claim } = useClaimCoupon();
  // Before the stored location is read, show the page's shape, not "Choose location" (UX P0-1).
  if (!ready)
    return (
      <div className="flex flex-col gap-3 sm:gap-4" aria-busy="true">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    );
  return (
    <SearchView
      q={q}
      origin={location}
      offers={offers.data?.pages.flatMap((p) => p.items) ?? []}
      shops={shops.data?.pages.flatMap((p) => p.items) ?? []}
      state={offers.isPending || shops.isPending ? 'loading' : offers.isError || shops.isError ? 'error' : 'ready'}
      onRetry={() => {
        void offers.refetch();
        void shops.refetch();
      }}
      onGetCoupon={(item) => item.coupon && claim({ couponId: item.coupon.id, offerId: item.offer.id, shopId: item.shop.id })}
    />
  );
}
