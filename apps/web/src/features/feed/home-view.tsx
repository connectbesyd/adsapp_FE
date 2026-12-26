'use client';

import { type BannerList, type Category, type FeedItem, type ShopCard } from '@adsapp/shared';
import { Button, Card, cn, EmptyState, ErrorState } from '@adsapp/ui';
import { SearchX } from 'lucide-react';
import { Fragment, type ReactNode, useEffect, useRef } from 'react';
import { POST_LIST } from '@/components/feed-post';
import { OfferCard, OfferCardSkeleton } from '@/components/offer-card';
import { PageMascot } from '@/features/guide/page-mascot';
import { LocationPrompt } from '@/features/location/location-prompt';
import { haversine } from '@/lib/format';
import { BannerCarousel, BannerSkeleton } from './banner-carousel';
import { QuickLinks } from './quick-links';
import { FeedFilterBar } from './feed-filter-bar';
import { type FeedFilters } from './feed-filters';
import { HomeHeader } from './home-header';
import { premiumRowAfter, PremiumShopsRow } from './premium-shops';

export interface HomeViewProps {
  /** null = no location chosen yet. */
  origin: { lat: number; lng: number } | null;
  banners: BannerList['banners'];
  /** Holds the banners' place while they load, so the posts under them don't jump. */
  bannersLoading?: boolean;
  categories: Category[];
  /** Holds the categories card's place while they load, so the posts under it don't jump. */
  categoriesLoading?: boolean;
  /** Place chips, under the filters. */
  places?: ReactNode;
  /** Premium shops nearby, shown in rows between the posts. */
  premiumShops: ShopCard[];
  items: FeedItem[];
  status: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  /** Shops near you, under the last post (or in place of posts when there are none). */
  nearbyShops?: ReactNode;
  filters: FeedFilters;
  onFiltersChange: (patch: Partial<FeedFilters>) => void;
  onGetCoupon: (item: FeedItem) => void;
  claimingId: string | null;
}

/**
 * Home (U-04, U-05, U-07, U-10): the header (search, banners, categories), then the offers
 * feed with rows of Premium shops between the posts.
 */
export function HomeView(p: HomeViewProps) {
  if (!p.origin) return <LocationPrompt />;
  const filtered =
    p.filters.category || p.filters.openNow || p.filters.type !== 'all' || p.filters.discountType;
  /** Something in the filter row is set: the row stays pinned while scrolling. */
  const filtersOn =
    p.filters.openNow ||
    p.filters.type !== 'all' ||
    p.filters.sort !== 'popular' ||
    p.filters.discountType !== null;
  /** Categories and filters are one block, with no gap; the banner above is its own. */
  const joined = p.categories.length > 0 || !!p.categoriesLoading;

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* The page's title for screen readers; the sections below start at h2. */}
      <h1 className="sr-only">Offers near you</h1>
      <HomeHeader
        banner={
          p.bannersLoading ? (
            <BannerSkeleton />
          ) : p.banners.length > 0 ? (
            <BannerCarousel banners={p.banners} />
          ) : null
        }
        categories={p.categories}
        loading={p.categoriesLoading}
        selected={p.filters.category}
        onSelect={(category) => p.onFiltersChange({ category })}
      />
      {/* The filter chips in a white card. While a filter is on they stay pinned under the top
          bar; the strip around the card keeps the page grey to hide the posts scrolling under it. */}
      <div
        className={cn(
          // -my-2 cancels py-2, so the gap around the filter card matches the page's other gaps.
          // On phones the card runs edge to edge (no grey sides), as wide as the posts.
          'bg-canvas -mx-3 -my-2 py-2 sm:-mx-4 sm:px-4 md:mx-0 md:px-0',
          joined && '-mt-3 pt-0 sm:-mt-4',
          // Pinned under the top bar only while a filter is on (16 Dec 2026).
          filtersOn &&
            'follows-top-bar sticky top-[var(--mobile-bar,calc(4rem+env(safe-area-inset-top)))] z-30 transition-[top] duration-200 ease-out motion-reduce:transition-none md:top-24 md:z-20',
        )}
      >
        {/* keep-inset: the strip around it already runs edge to edge (globals.css). */}
        <Card
          data-guide="filters"
          className={cn(
            'keep-inset px-3 py-2.5 max-sm:rounded-none sm:px-4',
            joined && 'rounded-t-none',
          )}
        >
          <FeedFilterBar filters={p.filters} onChange={p.onFiltersChange} />
        </Card>
      </div>
      {p.places}
      <QuickLinks />

      <section aria-label="Offers near you" data-guide="feed" className={POST_LIST}>
        {p.status === 'loading' ? (
          <>
            <OfferCardSkeleton />
            <OfferCardSkeleton />
          </>
        ) : p.status === 'error' ? (
          <Card>
            <ErrorState onRetry={p.onRetry} />
          </Card>
        ) : p.items.length === 0 ? (
          <Card>
            <EmptyState
              icon={<SearchX className="size-6" aria-hidden />}
              art={filtered ? undefined : <PageMascot />}
              title={filtered ? 'Nothing matches these filters' : 'No offers nearby yet'}
              body={
                filtered
                  ? 'Try clearing a filter or looking a bit further away.'
                  : 'Try a bigger radius from the location menu at the top.'
              }
              action={
                filtered ? (
                  <Button
                    variant="soft"
                    onClick={() =>
                      p.onFiltersChange({
                        type: 'all',
                        category: null,
                        openNow: false,
                        discountType: null,
                      })
                    }
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <>
            {p.items.map((item, i) => {
              const row = premiumRowAfter(i, p.items.length, p.premiumShops);
              return (
                <Fragment key={item.offer.id}>
                  <OfferCard
                    priority={i === 0}
                    item={item}
                    distanceM={haversine(p.origin!, item.shop.location)}
                    onGetCoupon={p.onGetCoupon}
                    claiming={p.claimingId === item.coupon?.id}
                  />
                  {row && (
                    <PremiumShopsRow shops={row} origin={p.origin!} categories={p.categories} />
                  )}
                </Fragment>
              );
            })}
            {p.hasMore && <LoadMore loading={p.loadingMore} onLoadMore={p.onLoadMore} />}
          </>
        )}
      </section>
      {p.nearbyShops}
    </div>
  );
}

/** How many pages load on their own when scrolled to; after that the button stays (saves data on 2G). */
const AUTO_PAGES = 3;

/** "Show more offers", which also loads by itself for the first few pages (UX P2-5). */
function LoadMore({ loading, onLoadMore }: { loading: boolean; onLoadMore: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const auto = useRef(0);
  const latest = useRef(onLoadMore);
  useEffect(() => {
    latest.current = onLoadMore;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el || loading || auto.current >= AUTO_PAGES || typeof IntersectionObserver === 'undefined')
      return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || auto.current >= AUTO_PAGES) return;
        auto.current += 1;
        io.disconnect();
        latest.current();
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loading]);
  return (
    <Button ref={ref} variant="outline" size="lg" loading={loading} onClick={onLoadMore}>
      Show more offers
    </Button>
  );
}
