'use client';

import {
  type BannerList,
  type Category,
  type FeedPage,
  type OfferPage,
  type PublicItemPage,
  type PublicShop,
  type ShopPage,
} from '@adsapp/shared';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { type FeedFilters } from '@/features/feed/feed-filters';
import { userApi } from '@/lib/api';
import { type BrowseLocation, type Radius } from '@/lib/location';
import { useUserSession } from '@/lib/session';

/** Public browsing (U-04 – U-10). Location goes with each request only (rule 1). */

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () =>
      userApi.get<Category[]>('/categories', { auth: false, schema: 'categorySchema[]' }),
    staleTime: 10 * 60_000,
  });
}

const where = (loc: BrowseLocation, radiusKm: Radius) => ({ lat: loc.lat, lng: loc.lng, radiusKm });

export function useBanners(loc: BrowseLocation | null, radiusKm: Radius) {
  return useQuery({
    queryKey: ['banners', loc?.lat, loc?.lng, radiusKm],
    enabled: !!loc,
    queryFn: () =>
      userApi.get<BannerList>('/browse/banners', {
        auth: false,
        query: where(loc!, radiusKm),
        schema: 'bannerListSchema',
      }),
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

/** Query-key part for per-user fields: the user's id, or 'guest'. */
export function sessionKey(s: ReturnType<typeof useUserSession>): string {
  return s.status === 'authenticated' ? (s.user?.id ?? 'guest') : 'guest';
}

/** The feed request's query; early-feed.tsx builds the same address before the app has loaded. */
export function feedQuery(
  loc: Pick<BrowseLocation, 'lat' | 'lng'>,
  radiusKm: Radius,
  filters: FeedFilters,
  page: number,
  q?: string,
) {
  return {
    lat: loc.lat,
    lng: loc.lng,
    radiusKm,
    ...filterQuery(filters, q),
    type: filters.type,
    discountType: filters.discountType ?? undefined,
    page,
  };
}

/** Offers and coupons feed, 20 a page (U-05). Server cache: 60 s. */
export function useFeed(
  loc: BrowseLocation | null,
  radiusKm: Radius,
  filters: FeedFilters,
  q?: string,
) {
  // Sent with the session (once known) so each card carries `liked` and `saved`; a guest page has null for both.
  const session = useUserSession();
  return useInfiniteQuery({
    queryKey: ['feed', loc?.lat, loc?.lng, radiusKm, filters, q ?? null, sessionKey(session)],
    enabled: !!loc && session.status !== 'unknown' && (q === undefined || q.trim().length >= 2),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      userApi.get<FeedPage>('/browse/feed', {
        signal,
        query: feedQuery(loc!, radiusKm, filters, pageParam, q),
        schema: 'feedPageSchema',
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    // Coming back to an old feed fetches every loaded page again, one after another, so it is
    // kept 5 minutes; pulling down (or a like) refreshes it sooner.
    staleTime: 5 * 60_000,
  });
}

/** The shop list sorts by distance (the default) or newest; the feed's "popular" means distance here. */
export const shopSort = (s?: FeedFilters['sort']): 'distance' | 'newest' =>
  s === 'newest' ? 'newest' : 'distance';

/** Shops list and map pins (U-06). */
export function useShopList(
  loc: BrowseLocation | null,
  radiusKm: Radius,
  filters: Partial<FeedFilters>,
  q?: string,
) {
  return useInfiniteQuery({
    queryKey: [
      'shops',
      loc?.lat,
      loc?.lng,
      radiusKm,
      filters.category,
      filters.openNow,
      filters.appointments,
      filters.delivery,
      shopSort(filters.sort),
      q ?? null,
    ],
    enabled: !!loc && (q === undefined || q.trim().length >= 2),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      userApi.get<ShopPage>('/browse/shops', {
        auth: false,
        signal,
        query: {
          ...where(loc!, radiusKm),
          ...filterQuery({ ...filters, sort: undefined }, q),
          sort: shopSort(filters.sort),
          appointments: filters.appointments ? true : undefined,
          delivery: filters.delivery ? true : undefined,
          page: pageParam,
        },
        schema: 'shopPageSchema',
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

/**
 * Premium shops nearby with their top offer, for the "Top offers" rows between the feed's posts
 * (23 Dec 2026): the nearest 20, in the feed's category and "open now". Sent with the session
 * (once known) so each offer carries `liked`. A shop without an offer photo has no tile.
 */
export function usePremiumShops(
  loc: BrowseLocation | null,
  radiusKm: Radius,
  { category, openNow }: Pick<FeedFilters, 'category' | 'openNow'>,
) {
  const session = useUserSession();
  return useQuery({
    queryKey: [
      'premium-shops',
      loc?.lat,
      loc?.lng,
      radiusKm,
      category,
      openNow,
      sessionKey(session),
    ],
    enabled: !!loc && session.status !== 'unknown',
    queryFn: ({ signal }) =>
      userApi.get<ShopPage>('/browse/shops', {
        auth: session.status === 'authenticated',
        signal,
        // Not the feed's own `sort` ("popular"): the shops list doesn't accept it.
        query: { ...where(loc!, radiusKm), ...filterQuery({ category, openNow }), premium: true },
        schema: 'shopPageSchema',
      }),
    select: (page) => page.items.filter((s) => s.premium && s.topOffer?.poster),
    staleTime: 60_000,
  });
}

/** Premium suggestions look at least this far: within 1 km there is often none. */
const SUGGEST_KM: Radius = 10;

/**
 * Premium shops that take tokens, or that deliver, nearest first: the laptop side column of Book
 * a token and Order online (29 Dec 2026). The page's own category and "open now" don't change
 * it. The same for everybody, so it is asked for without the session.
 */
export function usePremiumSuggestions(
  loc: BrowseLocation | null,
  radiusKm: Radius,
  kind: 'book' | 'delivery' | null,
) {
  const reach = radiusKm > SUGGEST_KM ? radiusKm : SUGGEST_KM;
  return useQuery({
    queryKey: ['premium-suggestions', loc?.lat, loc?.lng, reach, kind],
    enabled: !!loc && !!kind,
    queryFn: ({ signal }) =>
      userApi.get<ShopPage>('/browse/shops', {
        auth: false,
        signal,
        query: {
          ...where(loc!, reach),
          premium: true,
          appointments: kind === 'book' ? true : undefined,
          delivery: kind === 'delivery' ? true : undefined,
        },
        schema: 'shopPageSchema',
      }),
    select: (page) => page.items,
    staleTime: 60_000,
  });
}

/** Shops taking tokens, nearest first, with any package: beside one shop's booking page (30 Dec 2026). */
export function useNearbyBookings(loc: BrowseLocation | null, radiusKm: Radius) {
  const reach = radiusKm > SUGGEST_KM ? radiusKm : SUGGEST_KM;
  return useQuery({
    queryKey: ['nearby-bookings', loc?.lat, loc?.lng, reach],
    enabled: !!loc,
    queryFn: ({ signal }) =>
      userApi.get<ShopPage>('/browse/shops', {
        auth: false,
        signal,
        query: { ...where(loc!, reach), appointments: true },
        schema: 'shopPageSchema',
      }),
    select: (page) => page.items,
    staleTime: 60_000,
  });
}

/**
 * The nearest coupons that can still be claimed: beside the coupon wallet on laptops
 * (30 Dec 2026). Sent with the session (once known), so each card says whether it is from the
 * caller's own shop.
 */
export function useNearbyCoupons(loc: BrowseLocation | null, radiusKm: Radius) {
  const session = useUserSession();
  const reach = radiusKm > SUGGEST_KM ? radiusKm : SUGGEST_KM;
  return useQuery({
    queryKey: ['nearby-coupons', loc?.lat, loc?.lng, reach, sessionKey(session)],
    enabled: !!loc && session.status !== 'unknown',
    queryFn: ({ signal }) =>
      userApi.get<FeedPage>('/browse/feed', {
        signal,
        query: { ...where(loc!, reach), type: 'coupons', sort: 'distance' },
        schema: 'feedPageSchema',
      }),
    select: (page) => page.items,
    staleTime: 60_000,
  });
}

/**
 * The public shop page. Server-rendered for guests and link previews; once
 * a session exists it is fetched again with the token for "following" and
 * "already claimed".
 */
function shopKey(slug: string, session: ReturnType<typeof useUserSession>) {
  return ['shop', slug, session.status === 'authenticated' ? session.user?.id : 'guest'] as const;
}

/**
 * The same shop as the page's usePublicShop, read from the shared cache (the
 * page fills it first): for the laptop side column on shop pages.
 */
export function useShopForRail(slug: string) {
  const session = useUserSession();
  return useQuery({
    queryKey: shopKey(slug, session),
    queryFn: () =>
      userApi.get<PublicShop>(`/browse/shops/${encodeURIComponent(slug)}`, {
        schema: 'publicShopSchema',
      }),
    staleTime: 60_000,
    enabled: session.status !== 'unknown',
  });
}

export function usePublicShop(slug: string, initial: PublicShop) {
  const session = useUserSession();
  return useQuery({
    queryKey: shopKey(slug, session),
    queryFn: () =>
      userApi.get<PublicShop>(`/browse/shops/${encodeURIComponent(slug)}`, {
        schema: 'publicShopSchema',
      }),
    initialData: session.status === 'authenticated' ? undefined : initial,
    // The server-rendered copy can be up to a minute old (ISR): show it, then
    // check once in the browser so ended offers and coupon counts catch up (test report T-10).
    initialDataUpdatedAt: 0,
    placeholderData: initial,
    enabled: session.status !== 'unknown',
  });
}

/**
 * The shop page carries the first 50 items (U-09, LIM-15); later pages come
 * from GET /browse/shops/:slug/items?page=2…, fetched only once asked for.
 */
export function useMoreShopItems(slug: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ['shop-items', slug],
    enabled,
    initialPageParam: 2,
    queryFn: ({ pageParam }) =>
      userApi.get<PublicItemPage>(`/browse/shops/${encodeURIComponent(slug)}/items`, {
        query: { page: String(pageParam) },
        schema: 'publicItemPageSchema',
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}

export function useOfferPage(id: string, initial: OfferPage) {
  const session = useUserSession();
  return useQuery({
    queryKey: ['offer', id, session.status === 'authenticated' ? session.user?.id : 'guest'],
    queryFn: () =>
      userApi.get<OfferPage>(`/browse/offers/${encodeURIComponent(id)}`, {
        schema: 'offerPageSchema',
      }),
    initialData: session.status === 'authenticated' ? undefined : initial,
    // The server-rendered copy can be up to a minute old (ISR): show it, then
    // check once in the browser so ended offers and coupon counts catch up (test report T-10).
    initialDataUpdatedAt: 0,
    placeholderData: initial,
    enabled: session.status !== 'unknown',
  });
}
