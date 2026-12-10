'use client';

import { type BannerList, type Category, type FeedItem } from '@adsapp/shared';
import { Button, Card, Chip, EmptyState, ErrorState, Segmented, Tabs } from '@adsapp/ui';
import { Clock3, SearchX } from 'lucide-react';
import { OfferCard, OfferCardSkeleton } from '@/components/offer-card';
import { LocationPrompt } from '@/features/location/location-prompt';
import { haversine } from '@/lib/format';
import { BannerCarousel } from './banner-carousel';
import { CategoryStrip } from './category-strip';
import { type FeedFilters, type FeedSort, type FeedType } from './feed-filters';

export interface HomeViewProps {
  /** null = no location chosen yet. */
  origin: { lat: number; lng: number } | null;
  banners: BannerList['banners'];
  categories: Category[];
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

const TYPE_TABS: { value: FeedType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'offers', label: 'Offers' },
  { value: 'coupons', label: 'Coupons' },
];

/** Home (U-04, U-05, U-07, U-10): banners, categories, then the offers feed. */
export function HomeView(p: HomeViewProps) {
  if (!p.origin) return <LocationPrompt />;
  const filtered = p.filters.category || p.filters.openNow || p.filters.type !== 'all';

  return (
    <div className="flex flex-col gap-4 sm:gap-8">
      <BannerCarousel banners={p.banners} />
      <CategoryStrip
        categories={p.categories}
        selected={p.filters.category}
        onSelect={(category) => p.onFiltersChange({ category })}
      />

      <section aria-label="Offers near you" className="flex flex-col gap-4">
        <Card className="flex flex-col gap-3 px-4 pt-1 pb-3 sm:px-[18px]">
          <Tabs
            label="Show"
            items={TYPE_TABS}
            value={p.filters.type}
            onChange={(type) => p.onFiltersChange({ type })}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Chip
              selected={p.filters.openNow}
              onClick={() => p.onFiltersChange({ openNow: !p.filters.openNow })}
              icon={<Clock3 className="size-4" aria-hidden />}
            >
              Open now
            </Chip>
            <Segmented<FeedSort>
              label="Sort by"
              size="sm"
              value={p.filters.sort}
              onChange={(sort) => p.onFiltersChange({ sort })}
              options={[
                { value: 'distance', label: 'Nearest' },
                { value: 'newest', label: 'Newest' },
              ]}
            />
          </div>
        </Card>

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
                    onClick={() => p.onFiltersChange({ type: 'all', category: null, openNow: false })}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <>
            {p.items.map((item) => (
              <OfferCard
                key={item.offer.id}
                item={item}
                distanceM={haversine(p.origin!, item.shop.location)}
                onGetCoupon={p.onGetCoupon}
                claiming={p.claimingId === item.coupon?.id}
              />
            ))}
            {p.hasMore && (
              <Button variant="outline" size="lg" loading={p.loadingMore} onClick={p.onLoadMore}>
                Show more offers
              </Button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
