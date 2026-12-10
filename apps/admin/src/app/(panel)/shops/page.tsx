'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { type ShopFilters, ShopsView } from '@/features/shops/shops-views';
import { useCategories, useShops } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';
import { useDebounced } from '@/lib/use-debounced';

/** Shops directory (A-05). */
export default function ShopsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const role = useAdminRole()!;
  const [filters, setFilters] = useState<ShopFilters>({ q: '', status: (params.get('status') as ShopFilters['status']) ?? '', plan: '', place: '', pincodeSuspect: (params.get('pincodeSuspect') as ShopFilters['pincodeSuspect']) ?? '', categoryId: '' });
  const debounced = useDebounced(filters, 300);
  const q = useShops(shopQuery(debounced));
  const categories = useCategories();
  return (
    <ShopsView
      shops={q.data?.pages.flatMap((p) => p.shops) ?? []}
      role={role}
      filters={filters}
      onFilters={setFilters}
      categories={categories.data ?? []}
      state={q.isPending ? 'loading' : q.isError ? 'error' : 'ready'}
      hasMore={!!q.hasNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
      onOpen={(s) => router.push(`/shops/${s.id}`)}
    />
  );
}

/** The place box takes a 6-digit pincode, or a whole district name (matched exactly, any case). */
function shopQuery(f: ShopFilters): Record<string, string> {
  const { place, ...rest } = f;
  const p = place.trim();
  if (/^\d{6}$/.test(p)) return { ...rest, pincode: p };
  if (p.length >= 2) return { ...rest, district: p };
  return rest;
}
