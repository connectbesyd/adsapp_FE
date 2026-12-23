'use client';

import { Skeleton } from '@adsapp/ui';
import { Suspense } from 'react';
import { PlaceChips } from '@/components/place-chips';
import { OfferCardSkeleton } from '@/components/offer-card';
import { useFeedFilters } from '@/features/feed/feed-filters';
import { HomeHeaderSkeleton } from '@/features/feed/home-header';
import { HomeView } from '@/features/feed/home-view';
import { useBrowseLocation } from '@/lib/location';
import { useClaimCoupon } from '@/queries/actions';
import { useBanners, useCategories, useFeed, usePremiumShops } from '@/queries/browse';

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-3 sm:gap-4" aria-busy="true">
      <HomeHeaderSkeleton />
      <Skeleton className="-mt-3 aspect-[12/5] w-auto rounded-none max-md:mx-[calc(50%-50vw)] sm:-mt-4" />
      <OfferCardSkeleton />
    </div>
  );
}

/**
 * Home (U-04, U-05, U-07): GET /browse/banners, /categories, /browse/feed.
 * The filters live in the URL (`useSearchParams`), which needs a Suspense
 * boundary or `next build` fails prerendering this page.
 */
export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <Home />
    </Suspense>
  );
}

function Home() {
  const { location, radiusKm, ready } = useBrowseLocation();
  const [filters, setFilters] = useFeedFilters();
  const banners = useBanners(location, radiusKm);
  const categories = useCategories();
  const feed = useFeed(location, radiusKm, filters);
  const premium = usePremiumShops(location, radiusKm, filters);
  const { claim, claimingId } = useClaimCoupon();

  if (!ready) return <HomeSkeleton />;

  return (
    <HomeView
      places={<PlaceChips />}
      premiumShops={premium.data ?? []}
      origin={ready ? location : null}
      banners={banners.data?.banners ?? []}
      categories={categories.data ?? []}
      categoriesLoading={categories.isPending}
      items={feed.data?.pages.flatMap((p) => p.items) ?? []}
      status={!ready || feed.isPending ? 'loading' : feed.isError ? 'error' : 'ready'}
      hasMore={!!feed.hasNextPage}
      loadingMore={feed.isFetchingNextPage}
      onLoadMore={() => void feed.fetchNextPage()}
      onRetry={() => void feed.refetch()}
      filters={filters}
      onFiltersChange={setFilters}
      onGetCoupon={(item) =>
        item.coupon &&
        claim({ couponId: item.coupon.id, offerId: item.offer.id, shopId: item.shop.id })
      }
      claimingId={claimingId}
    />
  );
}
