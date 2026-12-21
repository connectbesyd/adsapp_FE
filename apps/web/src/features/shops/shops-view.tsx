'use client';

import { type Category, RADII_KM, type ShopCard } from '@adsapp/shared';
import {
  Button,
  Card,
  Chip,
  cn,
  EmptyState,
  ErrorState,
  SearchInput,
  SearchSelect,
  Skeleton,
} from '@adsapp/ui';
import { Bike, CalendarClock, Clock3, Search, Store } from 'lucide-react';
import { categoryOptions } from '@/components/category-select';
import { EventsStrip } from '@/components/events-strip';
import { PageHeader, SectionBand } from '@/components/page-header';
import { ShopListCard } from '@/components/shop-list-card';
import { LocationLine } from '@/features/location/location-line';
import { LocationPrompt } from '@/features/location/location-prompt';
import { haversine, plural } from '@/lib/format';
import { locationStore, type Radius } from '@/lib/location';
import { type FeedFilters } from '@/features/feed/feed-filters';
import { shopSort } from '@/queries/browse';

/** Fewer results than this, with a bigger radius left: offer to search further. */
const FEW = 5;

const MODES = {
  book: {
    title: 'Book a token',
    search: 'Search shops taking tokens',
    count: (n: string) => `${n} taking tokens`,
    few: (n: number) => `Only ${n} nearby ${n === 1 ? 'takes' : 'take'} tokens`,
    none: 'No shops take tokens here yet',
  },
  delivery: {
    title: 'Home delivery',
    search: 'Search shops that deliver',
    count: (n: string) => `${n} delivering to you`,
    few: (n: number) => `Only ${n} nearby ${n === 1 ? 'delivers' : 'deliver'}`,
    none: 'No shops deliver here yet',
  },
  all: {
    title: 'Shops near you',
    search: 'Search shops',
    count: (n: string) => `${n} nearby`,
    few: (n: number) => `Only ${plural(n, 'shop')} nearby`,
    none: 'No shops found here',
  },
} as const;

/** Chips in the Events page's style (22 Dec 2026): 8 px corners, light blue when on. */
const chip = (on: boolean) =>
  cn(
    'h-10 rounded-[8px] px-3.5 font-medium pointer-coarse:h-10',
    on ? 'border-primary bg-primary-soft text-primary-ink' : 'border-line',
  );

/**
 * Shops near you (U-06), to the owner's "Book a token" design (21 Dec 2026): the
 * header (title, location line; no map button, as there is no map: Google Maps isn't used) with search and a row of chips under it, a grey
 * count, the shops, an offer to look further when there are few, and events near you.
 * The same page is "Book a token" (?appointments=true) and "Home delivery" (?delivery=true).
 */
export function ShopsView({
  origin,
  radiusKm,
  shops,
  categories,
  filters,
  onFiltersChange,
  q,
  onQ,
  state,
  hasMore,
  loadingMore,
  onLoadMore,
  onRetry,
}: {
  origin: { lat: number; lng: number } | null;
  radiusKm: Radius;
  shops: ShopCard[];
  categories: Category[];
  filters: FeedFilters;
  onFiltersChange: (patch: Partial<FeedFilters>) => void;
  q: string;
  onQ: (q: string) => void;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  if (!origin) return <LocationPrompt />;

  const kind = filters.appointments ? 'book' : filters.delivery ? 'delivery' : 'all';
  const m = MODES[kind];
  const sort = shopSort(filters.sort);
  const nextRadius = RADII_KM.find((r) => r > radiusKm) as Radius | undefined;
  const searching = q.trim().length >= 2;
  const filtered = !!filters.category || filters.openNow;
  const categoryName = categories.find((c) => c.slug === filters.category)?.name;

  const widen =
    nextRadius && !hasMore && !searching && shops.length < FEW ? (
      // A card around the button, so it runs edge to edge on phones like the other cards.
      <div className="bg-surface rounded-card overflow-hidden">
        <button
          type="button"
          onClick={() => locationStore.setRadius(nextRadius)}
          className="hover:bg-subtle flex w-full items-center gap-3 px-4 py-3.5 text-left sm:px-5"
        >
          <span className="bg-primary-soft text-primary-ink flex size-10 shrink-0 items-center justify-center rounded-full">
            <Search className="size-[18px]" aria-hidden />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-ink text-[15px] font-semibold">
              {shops.length ? m.few(shops.length) : m.none}
            </span>
            <span className="text-muted text-[13px]">Search up to {nextRadius} km to see more</span>
          </span>
          <span className="text-primary-ink text-[15px] font-semibold">Show</span>
        </button>
      </div>
    ) : null;

  return (
    <div className="flex flex-col gap-2 sm:gap-4">
      <PageHeader
        title={m.title}
        subtitle={<LocationLine />}
        below={
          <>
            <SearchInput
              aria-label={m.search}
              enterKeyHint="search"
              placeholder={m.search}
              value={q}
              onChange={(e) => onQ(e.target.value)}
              onClear={() => onQ('')}
              maxLength={60}
            />
            <div
              role="toolbar"
              aria-label="Filter shops"
              className="-mx-4 flex scrollbar-none gap-2 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:px-0"
            >
              <SearchSelect
                aria-label="Category"
                variant="chip"
                className={chip(!!filters.category)}
                value={filters.category ?? ''}
                onChange={(slug) => onFiltersChange({ category: slug || null })}
                triggerText={categoryName ?? 'All'}
                searchPlaceholder="Find a category"
                options={categoryOptions(categories, 'All categories', 'slug')}
              />
              <Chip
                selected={filters.openNow}
                className={chip(filters.openNow)}
                onClick={() => onFiltersChange({ openNow: !filters.openNow })}
                icon={filters.openNow ? <Clock3 className="size-4" aria-hidden /> : undefined}
              >
                Open now
              </Chip>
              {kind !== 'book' && (
                <Chip
                  selected={filters.appointments}
                  className={chip(filters.appointments)}
                  onClick={() => onFiltersChange({ appointments: !filters.appointments })}
                  icon={
                    filters.appointments ? (
                      <CalendarClock className="size-4" aria-hidden />
                    ) : undefined
                  }
                >
                  Book a token
                </Chip>
              )}
              {kind !== 'delivery' && (
                <Chip
                  selected={filters.delivery}
                  className={chip(filters.delivery)}
                  onClick={() => onFiltersChange({ delivery: !filters.delivery })}
                  icon={filters.delivery ? <Bike className="size-4" aria-hidden /> : undefined}
                >
                  Home delivery
                </Chip>
              )}
              <SearchSelect
                aria-label="Sort shops"
                variant="chip"
                className={chip(sort === 'newest')}
                searchable={false}
                active={sort === 'newest'}
                value={sort}
                onChange={(v) => onFiltersChange({ sort: v === 'newest' ? 'newest' : 'distance' })}
                triggerText={`Sort: ${sort === 'newest' ? 'Newest' : 'Nearest'}`}
                options={[
                  { value: 'distance', label: 'Nearest first' },
                  { value: 'newest', label: 'Newest first' },
                ]}
              />
            </div>
          </>
        }
      />

      {state === 'loading' ? (
        <>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </>
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : shops.length === 0 ? (
        <>
          <Card>
            <EmptyState
              icon={<Store className="size-6" />}
              title={searching ? `No shops called “${q.trim()}”` : m.none}
              body={filtered ? 'Try clearing the filters.' : 'Try a bigger radius.'}
              action={
                filtered ? (
                  <Button
                    variant="soft"
                    onClick={() => onFiltersChange({ category: null, openNow: false })}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </Card>
          {widen}
        </>
      ) : (
        <>
          <SectionBand className="pt-1">
            {m.count(`${plural(shops.length, 'shop')}${hasMore ? '+' : ''}`)}
          </SectionBand>
          <ul className="flex flex-col gap-2 sm:gap-3">
            {shops.map((s) => (
              <li key={s.id}>
                <ShopListCard
                  shop={s}
                  distanceM={haversine(origin, s.location)}
                  action={kind === 'delivery' ? 'order' : 'book'}
                />
              </li>
            ))}
          </ul>
          {hasMore && (
            <Button variant="outline" size="lg" loading={loadingMore} onClick={onLoadMore}>
              Show more shops
            </Button>
          )}
          {widen}
        </>
      )}
      <EventsStrip />
    </div>
  );
}
