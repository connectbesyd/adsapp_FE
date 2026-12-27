'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { type ShopFilters, ShopsView } from '@/features/shops/shops-views';
import { useCategories, useShops } from '@/lib/queries';
import { useDebounced } from '@/lib/use-debounced';

/** Shops directory (A-05). */
export default function ShopsPage() {
  const params = useSearchParams();
  const [filters, setFilters] = useState<ShopFilters>({ q: '', status: (params.get('status') as ShopFilters['status']) ?? '', plan: '', place: null, pincodeSuspect: (params.get('pincodeSuspect') as ShopFilters['pincodeSuspect']) ?? '', categoryId: '' });
  const debounced = useDebounced(filters, 300);
  const q = useShops(shopQuery(debounced));
  const categories = useCategories();
  return (
    <ShopsView
      shops={q.data?.pages.flatMap((p) => p.shops) ?? []}
      filters={filters}
      onFilters={setFilters}
      categories={categories.data ?? []}
      searching={debounced.q !== filters.q || q.isPlaceholderData}
      closestTo={q.data?.pages[0]?.closest && !q.isPlaceholderData ? debounced.q.trim() : null}
      state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
      hasMore={!!q.hasNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
    />
  );
}

/** The chosen place goes as the API's own filters: a pincode, a district with its state, or a state. */
function shopQuery({ place, ...rest }: ShopFilters): Record<string, string> {
  return { ...rest, pincode: place?.pincode ?? '', district: place?.district ?? '', state: place?.state ?? '' };
}
