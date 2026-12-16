'use client';

import { Skeleton } from '@adsapp/ui';
import { Suspense } from 'react';
import { PlaceChips } from '@/components/place-chips';
import { useFeedFilters } from '@/features/feed/feed-filters';
import { ShopsView } from '@/features/shops/shops-view';
import { stateOf } from '@/components/require-user';
import { useBrowseLocation } from '@/lib/location';
import { useCategories, useShopList } from '@/queries/browse';

function ShopsSkeleton() {
  return (
    <div className="flex flex-col gap-3 sm:gap-4" aria-busy="true">
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
    </div>
  );
}

/**
 * Shops near you (U-06): GET /browse/shops. The filters live in the URL
 * (`useSearchParams`), which needs a Suspense boundary or `next build` fails
 * prerendering this page.
 */
export default function ShopsPage() {
  return (
    <Suspense fallback={<ShopsSkeleton />}>
      <Shops />
    </Suspense>
  );
}

function Shops() {
  const { location, radiusKm, ready } = useBrowseLocation();
  const [filters, setFilters] = useFeedFilters();
  const shops = useShopList(location, radiusKm, filters);
  const categories = useCategories();
  // Before the stored location is read, show the list's shape, not "Choose location" (UX P0-1).
  if (!ready) return <ShopsSkeleton />;
  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {location && <PlaceChips className="pt-3 sm:pt-0" />}
      <ShopsView
      origin={location}
      shops={shops.data?.pages.flatMap((p) => p.items) ?? []}
      categories={categories.data ?? []}
      filters={filters}
      onFiltersChange={setFilters}
      state={stateOf(shops)}
      hasMore={!!shops.hasNextPage}
      loadingMore={shops.isFetchingNextPage}
      onLoadMore={() => void shops.fetchNextPage()}
      onRetry={() => void shops.refetch()}
      />
    </div>
  );
}
