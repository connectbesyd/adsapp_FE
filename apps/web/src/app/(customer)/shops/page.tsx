'use client';

import { Skeleton } from '@adsapp/ui';
import { Suspense, useState } from 'react';
import { useDebounced } from '@/components/place-search';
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
  const [q, setQ] = useState('');
  const query = useDebounced(q).trim();
  // The search runs from 2 letters; under that, the plain list.
  const shops = useShopList(location, radiusKm, filters, query.length >= 2 ? query : undefined);
  const categories = useCategories();
  const list = shops.data?.pages.flatMap((p) => p.items) ?? [];
  // While a new distance or filter loads, the old list stays on screen, but an old "none" would
  // name the new distance before anybody looked there.
  const state = shops.isPlaceholderData && list.length === 0 ? 'loading' : stateOf(shops);
  // Before the stored location is read, show the list's shape, not "Choose location" (UX P0-1).
  if (!ready) return <ShopsSkeleton />;
  return (
    <ShopsView
      origin={location}
      radiusKm={radiusKm}
      shops={list}
      categories={categories.data ?? []}
      filters={filters}
      onFiltersChange={setFilters}
      q={q}
      onQ={setQ}
      correctedTo={shops.data?.pages[0]?.correctedTo}
      state={state}
      hasMore={!!shops.hasNextPage}
      loadingMore={shops.isFetchingNextPage}
      onLoadMore={() => void shops.fetchNextPage()}
      onRetry={() => void shops.refetch()}
    />
  );
}
