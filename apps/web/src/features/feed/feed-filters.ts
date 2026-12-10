'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

/**
 * Feed filters in the URL (U-07), so back, refresh and shared links keep
 * them. Values mirror `feedQuerySchema` in @adsapp/shared; the server
 * validates them again.
 */
export type FeedType = 'all' | 'offers' | 'coupons';
/** `popular` joins when the API supports it (PRD §7, U-34). */
export type FeedSort = 'distance' | 'newest';

export interface FeedFilters {
  type: FeedType;
  category: string | null;
  openNow: boolean;
  sort: FeedSort;
}

export function useFeedFilters(): [FeedFilters, (patch: Partial<FeedFilters>) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = useMemo<FeedFilters>(() => {
    const type = params.get('type');
    const sort = params.get('sort');
    return {
      type: type === 'offers' || type === 'coupons' ? type : 'all',
      category: params.get('category'),
      openNow: params.get('openNow') === 'true',
      sort: sort === 'newest' ? 'newest' : 'distance',
    };
  }, [params]);

  const update = useCallback(
    (patch: Partial<FeedFilters>) => {
      const next = { ...filters, ...patch };
      const q = new URLSearchParams(params.toString());
      const set = (k: string, v: string | null) => (v ? q.set(k, v) : q.delete(k));
      set('type', next.type === 'all' ? null : next.type);
      set('category', next.category);
      set('openNow', next.openNow ? 'true' : null);
      set('sort', next.sort === 'distance' ? null : next.sort);
      const s = q.toString();
      router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
    },
    [filters, params, pathname, router],
  );

  return [filters, update];
}
