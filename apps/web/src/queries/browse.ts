'use client';

import {
  bannerListSchema,
  type BannerList,
  type Category,
  categorySchema,
  feedPageSchema,
  type FeedPage,
  type OfferPage,
  offerPageSchema,
  type PublicShop,
  publicShopSchema,
  shopPageSchema,
  type ShopPage,
} from '@adsapp/shared';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { type FeedFilters } from '@/features/feed/feed-filters';
import { userApi } from '@/lib/api';
import { arrayOf } from '@/lib/schemas';
import { type BrowseLocation, type Radius } from '@/lib/location';
import { useUserSession } from '@/lib/session';

/** Public browsing (U-04 – U-10). Location goes with each request only (rule 1). */

const categoryListSchema = arrayOf<Category>(categorySchema);

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => userApi.get<Category[]>('/categories', { auth: false, schema: categoryListSchema }),
    staleTime: 10 * 60_000,
  });
}

const where = (loc: BrowseLocation, radiusKm: Radius) => ({ lat: loc.lat, lng: loc.lng, radiusKm });

export function useBanners(loc: BrowseLocation | null, radiusKm: Radius) {
  return useQuery({
    queryKey: ['banners', loc?.lat, loc?.lng, radiusKm],
    enabled: !!loc,
    queryFn: () => userApi.get<BannerList>('/browse/banners', { auth: false, query: where(loc!, radiusKm), schema: bannerListSchema }),
    staleTime: 60_000,
  });
}

function filterQuery(f: Partial<FeedFilters>, q?: string) {
  return {
    category: f.category ?? undefined,
    openNow: f.openNow ? true : undefined,
    sort: f.sort,
    q: q && q.trim().length >= 2 ? q.trim() : undefined,
  };
}

/** Offers and coupons feed, 20 a page (U-05). Server cache: 60 s. */
export function useFeed(loc: BrowseLocation | null, radiusKm: Radius, filters: FeedFilters, q?: string) {
  return useInfiniteQuery({
    queryKey: ['feed', loc?.lat, loc?.lng, radiusKm, filters, q ?? null],
    enabled: !!loc && (q === undefined || q.trim().length >= 2),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      userApi.get<FeedPage>('/browse/feed', {
        auth: false,
        signal,
        query: { ...where(loc!, radiusKm), ...filterQuery(filters, q), type: filters.type, page: pageParam },
        schema: feedPageSchema,
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

/** Shops list and map pins (U-06). */
export function useShopList(loc: BrowseLocation | null, radiusKm: Radius, filters: Partial<FeedFilters>, q?: string) {
  return useInfiniteQuery({
    queryKey: ['shops', loc?.lat, loc?.lng, radiusKm, filters.category, filters.openNow, q ?? null],
    enabled: !!loc && (q === undefined || q.trim().length >= 2),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      userApi.get<ShopPage>('/browse/shops', {
        auth: false,
        signal,
        query: { ...where(loc!, radiusKm), ...filterQuery({ ...filters, sort: undefined }, q), page: pageParam },
        schema: shopPageSchema,
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

/**
 * The public shop page. Server-rendered for guests and link previews; once
 * a session exists it is fetched again with the token for "following" and
 * "already claimed".
 */
export function usePublicShop(slug: string, initial: PublicShop) {
  const session = useUserSession();
  return useQuery({
    queryKey: ['shop', slug, session.status === 'authenticated' ? session.user?.id : 'guest'],
    queryFn: () => userApi.get<PublicShop>(`/browse/shops/${encodeURIComponent(slug)}`, { schema: publicShopSchema }),
    initialData: session.status === 'authenticated' ? undefined : initial,
    placeholderData: initial,
    enabled: session.status !== 'unknown',
  });
}

export function useOfferPage(id: string, initial: OfferPage) {
  const session = useUserSession();
  return useQuery({
    queryKey: ['offer', id, session.status === 'authenticated' ? session.user?.id : 'guest'],
    queryFn: () => userApi.get<OfferPage>(`/browse/offers/${encodeURIComponent(id)}`, { schema: offerPageSchema }),
    initialData: session.status === 'authenticated' ? undefined : initial,
    placeholderData: initial,
    enabled: session.status !== 'unknown',
  });
}
