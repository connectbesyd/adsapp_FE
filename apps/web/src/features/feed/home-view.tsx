'use client';

import { type BannerList, type Category, type FeedItem } from '@adsapp/shared';
import { Button, Card, EmptyState, ErrorState } from '@adsapp/ui';
import { SearchX } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { OfferCard, OfferCardSkeleton } from '@/components/offer-card';
import { LiveSearch } from '@/components/shell/live-search';
import { LocationPrompt } from '@/features/location/location-prompt';
import { haversine } from '@/lib/format';
import { BannerCarousel } from './banner-carousel';
import { CategoryStrip, CategoryStripSkeleton } from './category-strip';
import { QuickLinks } from './quick-links';
import { FeedFilterBar } from './feed-filter-bar';
import { type FeedFilters } from './feed-filters';

export interface HomeViewProps {
  /** null = no location chosen yet. */
  origin: { lat: number; lng: number } | null;
  banners: BannerList['banners'];
  categories: Category[];
  /** Holds the categories card's place while they load, so the posts under it don't jump. */
  categoriesLoading?: boolean;
  items: FeedItem[];
  status: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  filters: FeedFilters;
  onFiltersChange: (patch: Partial<FeedFilters>) => void;
  onGetCoupon: (item: FeedItem) => void;
  claimingId: string | null;
}

/** Home (U-04, U-05, U-07, U-10): banners, categories, then the offers feed. */
export function HomeView(p: HomeViewProps) {
  if (!p.origin) return <LocationPrompt />;
  const filtered =
    p.filters.category || p.filters.openNow || p.filters.type !== 'all' || p.filters.discountType;

  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      {/* The page's title for screen readers; the sections below start at h2. */}
      <h1 className="sr-only">Offers near you</h1>
      {/* Phones: search right here; matches drop down under the box (UX P0-3). */}
      <LiveSearch className="mt-3 md:hidden" tone="onCanvas" pill />
      <BannerCarousel banners={p.banners} />
      <QuickLinks />
      {/* Heading + categories in a white card again (16 Dec 2026; on the page background since 14 Dec),
          then the filter chips straight on the page (16 Dec 2026: no white band or shadow behind
          them). They stay pinned under the top bar, so the strip keeps the page grey to hide the
          posts scrolling under it. */}
      {(p.categories.length > 0 || p.categoriesLoading) && (
        <Card className="flex flex-col gap-3 p-4 sm:p-[18px]">
          <h2 className="text-ink text-base font-bold">What are you looking for?</h2>
          {p.categories.length > 0 ? (
            <CategoryStrip
              categories={p.categories}
              selected={p.filters.category}
              onSelect={(category) => p.onFiltersChange({ category })}
            />
          ) : (
            <CategoryStripSkeleton />
          )}
        </Card>
      )}
      <div className="bg-canvas sticky top-[var(--mobile-bar,4rem)] z-30 -mx-3 px-3 py-2 transition-[top] duration-200 ease-out motion-reduce:transition-none sm:-mx-4 sm:px-4 md:top-24 md:z-20 md:mx-0 md:px-0">
        <FeedFilterBar filters={p.filters} onChange={p.onFiltersChange} />
      </div>

      <section aria-label="Offers near you" className="flex flex-col gap-4">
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
            {p.items.map((item, i) => (
              <OfferCard
                key={item.offer.id}
                priority={i === 0}
                item={item}
                distanceM={haversine(p.origin!, item.shop.location)}
                onGetCoupon={p.onGetCoupon}
                claiming={p.claimingId === item.coupon?.id}
              />
            ))}
            {p.hasMore && <LoadMore loading={p.loadingMore} onLoadMore={p.onLoadMore} />}
          </>
        )}
      </section>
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
