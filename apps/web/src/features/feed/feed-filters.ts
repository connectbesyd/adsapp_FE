'use client';

import { DiscountType } from '@adsapp/shared';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

/**
 * Feed filters in the URL (U-07), so back, refresh and shared links keep
 * them. Values mirror `feedQuerySchema` in @adsapp/shared; the server
 * validates them again.
 */
export type FeedType = 'all' | 'offers' | 'coupons';
/** Popular (likes, nearness and freshness, U-34) is the server's default; it stays out of the URL. */
export type FeedSort = 'popular' | 'distance' | 'newest';

export interface FeedFilters {
  type: FeedType;
  category: string | null;
  openNow: boolean;
  /** Shops list only: shops that take token bookings now. */
  appointments: boolean;
  /** Shops list only: shops that deliver now. */
  delivery: boolean;
  /** Feed only: posts with this kind of discount (% off, ₹ off, buy X get Y, free item). */
  discountType: DiscountType | null;
  sort: FeedSort;
}

const DISCOUNT_TYPES = Object.values(DiscountType) as string[];

export function useFeedFilters(): [FeedFilters, (patch: Partial<FeedFilters>) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = useMemo<FeedFilters>(() => {
    const type = params.get('type');
    const sort = params.get('sort');
    const offerType = params.get('offerType');
    return {
      type: type === 'offers' || type === 'coupons' ? type : 'all',
      category: params.get('category'),
      openNow: params.get('openNow') === 'true',
      appointments: params.get('appointments') === 'true',
      delivery: params.get('delivery') === 'true',
      discountType:
        offerType && DISCOUNT_TYPES.includes(offerType) ? (offerType as DiscountType) : null,
      sort: sort === 'newest' || sort === 'distance' ? sort : 'popular',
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
      set('appointments', next.appointments ? 'true' : null);
      set('delivery', next.delivery ? 'true' : null);
      set('offerType', next.discountType);
      set('sort', next.sort === 'popular' ? null : next.sort);
      const s = q.toString();
      router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
    },
    [filters, params, pathname, router],
  );

  return [filters, update];
}
