'use client';

import { useFeedFilters } from '@/features/feed/feed-filters';
import { ShopsView } from '@/features/shops/shops-view';
import { stateOf } from '@/components/require-user';
import { useBrowseLocation } from '@/lib/location';
import { useCategories, useShopList } from '@/queries/browse';

/** Shops near you (U-06): GET /browse/shops. */
export default function ShopsPage() {
  const { location, radiusKm } = useBrowseLocation();
  const [filters, setFilters] = useFeedFilters();
  const shops = useShopList(location, radiusKm, filters);
  const categories = useCategories();
  return (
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
  );
}
