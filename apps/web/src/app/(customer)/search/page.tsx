'use client';

import { useSearchParams } from 'next/navigation';
import { SearchView } from '@/features/search/search-view';
import { useBrowseLocation } from '@/lib/location';
import { useClaimCoupon } from '@/queries/actions';
import { useFeed, useShopList } from '@/queries/browse';

const ALL = { type: 'all' as const, category: null, openNow: false, sort: 'distance' as const };

/** Search (U-07): the feed and the shops list with `q`. */
export default function SearchPage() {
  const q = useSearchParams().get('q') ?? '';
  const { location, radiusKm } = useBrowseLocation();
  const offers = useFeed(location, radiusKm, ALL, q);
  const shops = useShopList(location, radiusKm, {}, q);
  const { claim } = useClaimCoupon();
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
