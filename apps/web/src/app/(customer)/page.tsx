'use client';

import { useFeedFilters } from '@/features/feed/feed-filters';
import { HomeView } from '@/features/feed/home-view';
import { useBrowseLocation } from '@/lib/location';
import { useClaimCoupon } from '@/queries/actions';
import { useBanners, useCategories, useFeed } from '@/queries/browse';

/** Home (U-04, U-05, U-07): GET /browse/banners, /categories, /browse/feed. */
export default function HomePage() {
  const { location, radiusKm, ready } = useBrowseLocation();
  const [filters, setFilters] = useFeedFilters();
  const banners = useBanners(location, radiusKm);
  const categories = useCategories();
  const feed = useFeed(location, radiusKm, filters);
  const { claim, claimingId } = useClaimCoupon();

  return (
    <HomeView
      origin={ready ? location : null}
      banners={banners.data?.banners ?? []}
      categories={categories.data ?? []}
      items={feed.data?.pages.flatMap((p) => p.items) ?? []}
      status={!ready || feed.isPending ? 'loading' : feed.isError ? 'error' : 'ready'}
      hasMore={!!feed.hasNextPage}
      loadingMore={feed.isFetchingNextPage}
      onLoadMore={() => void feed.fetchNextPage()}
      onRetry={() => void feed.refetch()}
      filters={filters}
      onFiltersChange={setFilters}
      onGetCoupon={(item) => item.coupon && claim({ couponId: item.coupon.id, offerId: item.offer.id, shopId: item.shop.id })}
      claimingId={claimingId}
    />
  );
}
