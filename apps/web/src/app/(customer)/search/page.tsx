'use client';

import { Skeleton } from '@adsapp/ui';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { SearchView } from '@/features/search/search-view';
import { useBrowseLocation } from '@/lib/location';
import { useClaimCoupon } from '@/queries/actions';
import { useFeed, useShopList } from '@/queries/browse';

const ALL = { type: 'all' as const, category: null, openNow: false, appointments: false, delivery: false, discountType: null, sort: 'popular' as const };

function SearchSkeleton() {
  return (
    <div className="flex flex-col gap-3 sm:gap-4" aria-busy="true">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
    </div>
  );
}

/**
 * Search (U-07): the feed and the shops list with `q`. `useSearchParams`
 * needs a Suspense boundary, or `next build` fails prerendering /search.
 */
export default function SearchPage() {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchResults />
    </Suspense>
  );
}

function SearchResults() {
  const q = useSearchParams().get('q') ?? '';
  const { location, radiusKm, ready } = useBrowseLocation();
  const offers = useFeed(location, radiusKm, ALL, q);
  const shops = useShopList(location, radiusKm, {}, q);
  const { claim, claimingId } = useClaimCoupon();
  // Before the stored location is read, show the page's shape, not "Choose location" (UX P0-1).
  if (!ready) return <SearchSkeleton />;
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
      claimingId={claimingId}
      correctedTo={{
        offers: offers.data?.pages[0]?.correctedTo,
        shops: shops.data?.pages[0]?.correctedTo,
      }}
      more={{
        offers: { hasMore: !!offers.hasNextPage, loading: offers.isFetchingNextPage, onLoad: () => void offers.fetchNextPage() },
        shops: { hasMore: !!shops.hasNextPage, loading: shops.isFetchingNextPage, onLoad: () => void shops.fetchNextPage() },
      }}
    />
  );
}
