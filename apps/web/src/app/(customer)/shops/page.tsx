'use client';

import { Skeleton } from '@adsapp/ui';
import { PlaceChips } from '@/components/place-chips';
import { useFeedFilters } from '@/features/feed/feed-filters';
import { ShopsView } from '@/features/shops/shops-view';
import { stateOf } from '@/components/require-user';
import { useBrowseLocation } from '@/lib/location';
import { useCategories, useShopList } from '@/queries/browse';

/** Shops near you (U-06): GET /browse/shops. */
export default function ShopsPage() {
  const { location, radiusKm, ready } = useBrowseLocation();
  const [filters, setFilters] = useFeedFilters();
  const shops = useShopList(location, radiusKm, filters);
  const categories = useCategories();
  // Before the stored location is read, show the list's shape, not "Choose location" (UX P0-1).
  if (!ready)
    return (
      <div className="flex flex-col gap-3 sm:gap-4" aria-busy="true">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    );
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
