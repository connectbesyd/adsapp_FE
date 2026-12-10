'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { type ShopFilters, ShopsView } from '@/features/shops/shops-views';
import { usePlaces, useShops } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';
import { useDebounced } from '@/lib/use-debounced';

/** Shops directory (A-05). */
export default function ShopsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const role = useAdminRole()!;
  const [filters, setFilters] = useState<ShopFilters>({ q: '', status: (params.get('status') as ShopFilters['status']) ?? '', plan: '', areaId: '', categoryId: '' });
  const debounced = useDebounced(filters, 300);
  const q = useShops({ ...debounced });
  const { areas, categories } = usePlaces();
  return (
    <ShopsView
      shops={q.data?.pages.flatMap((p) => p.shops) ?? []}
      role={role}
      filters={filters}
      onFilters={setFilters}
      areas={areas.data ?? []}
      categories={categories.data ?? []}
      state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
      hasMore={!!q.hasNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
      onOpen={(s) => router.push(`/shops/${s.id}`)}
    />
  );
}
