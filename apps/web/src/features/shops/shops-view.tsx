'use client';

import { type Category, type ShopCard } from '@adsapp/shared';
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
import { Bike, CalendarClock, Clock3, Store } from '@/components/solid-icons';
import { categoryOptions } from '@/components/category-select';
import { CorrectedSearch } from '@/components/corrected-search';
import { EventsStrip } from '@/components/events-strip';
import { PageHeader, SectionBand } from '@/components/page-header';
import { ShopListCard } from '@/components/shop-list-card';
import { nextRadius, WidenRadius } from '@/components/widen-radius';
import { NoShops } from './no-shops';
import { LocationPrompt } from '@/features/location/location-prompt';
import { haversine, plural } from '@/lib/format';
import { type Radius } from '@/lib/location';
import { type FeedFilters } from '@/features/feed/feed-filters';
import { shopSort } from '@/queries/browse';

/** Fewer results than this, with a bigger radius left: offer to search further. */
const FEW = 5;

const MODES = {
  book: {
    title: 'Book a token, skip the queue',
    subtitle: 'Arrive when it’s almost your turn.',
    count: (n: string) => `${n} taking tokens`,
    few: (n: number) => `Only ${n} nearby ${n === 1 ? 'takes' : 'take'} tokens`,
    none: (km: number) => `No shops within ${km} km take tokens yet`,
  },
  delivery: {
    title: 'Home delivery',
    subtitle: undefined,
    count: (n: string) => `${n} delivering to you`,
    few: (n: number) => `Only ${n} nearby ${n === 1 ? 'delivers' : 'deliver'}`,
    none: (km: number) => `No shops within ${km} km deliver yet`,
  },
  all: {
    title: 'Shops near you',
    subtitle: undefined,
    count: (n: string) => `${n} nearby`,
    few: (n: number) => `Only ${plural(n, 'shop')} nearby`,
    none: (km: number) => `No shops within ${km} km yet`,
  },
} as const;

/** Grey chips on the white header, light blue when on (owner's design, 27 Dec 2026). */
const chip = (on: boolean) =>
  cn(
    'rounded-[10px] px-3 font-medium pointer-coarse:h-10',
    on
      ? 'border-primary bg-primary-soft text-primary-ink'
      : 'bg-canvas hover:bg-canvas-hover border-transparent',
  );

/**
 * Shops near you (U-06), to the owner's "Book a token, skip the queue" design (27 Dec 2026): one
 * white card with the title, search and a row of grey chips, then a grey count, the shops, an
 * offer to look further when there are few or none (`NoShops`), and events near you.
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
  correctedTo,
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
  /** The spelling searched for, when nothing matched `q` itself. */
  correctedTo?: string;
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
  const further = nextRadius(radiusKm);
  const searching = q.trim().length >= 2;
  // Home delivery is a filter on Book a token, and the page itself on "Home delivery".
  const filtered = !!filters.category || filters.openNow || (kind === 'book' && !!filters.delivery);
  const categoryName = categories.find((c) => c.slug === filters.category)?.name;

  const widen =
    further && !hasMore && !searching && shops.length > 0 && shops.length < FEW ? (
      <WidenRadius title={m.few(shops.length)} to={further} />
    ) : null;

  return (
    <div className="flex flex-col gap-2 sm:gap-2.5">
      <PageHeader
        card
        title={m.title}
        subtitle={m.subtitle}
        below={
          <>
            <SearchInput
              aria-label="Search for a shop"
              enterKeyHint="search"
              placeholder="Search for a shop"
              className="border-field"
              micDivider={false}
              value={q}
              onChange={(e) => onQ(e.target.value)}
              onClear={() => onQ('')}
              maxLength={60}
            />
            <div
              role="toolbar"
              aria-label="Filter shops"
              className="-mx-4 flex scrollbar-none gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0"
            >
              <SearchSelect
                aria-label="Category"
                variant="chip"
                className={chip(!!filters.category)}
                value={filters.category ?? ''}
                onChange={(slug) => onFiltersChange({ category: slug || null })}
                triggerText={categoryName ?? 'All shops'}
                searchPlaceholder="Find a category"
                options={categoryOptions(categories, 'All categories', 'slug')}
              />
              <SearchSelect
                aria-label="Sort shops"
                variant="chip"
                className={chip(sort === 'newest')}
                searchable={false}
                active={sort === 'newest'}
                value={sort}
                onChange={(v) => onFiltersChange({ sort: v === 'newest' ? 'newest' : 'distance' })}
                triggerText={sort === 'newest' ? 'Newest' : 'Nearest'}
                options={[
                  { value: 'distance', label: 'Nearest first' },
                  { value: 'newest', label: 'Newest first' },
                ]}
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
      ) : shops.length === 0 && (searching || filtered) ? (
        <Card>
          <EmptyState
            icon={<Store className="size-6" />}
            title={searching ? `No shops called “${q.trim()}”` : 'No shops match these filters'}
            body={filtered ? 'Try clearing the filters.' : 'Try a bigger radius.'}
            action={
              filtered ? (
                <Button
                  variant="soft"
                  onClick={() =>
                    onFiltersChange({
                      category: null,
                      openNow: false,
                      ...(kind === 'book' && { delivery: false }),
                    })
                  }
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : shops.length === 0 ? (
        <NoShops
          title={m.none(radiusKm)}
          further={further}
          alertAt={kind === 'book' ? { lat: origin.lat, lng: origin.lng, radiusKm } : undefined}
        />
      ) : (
        <>
          {searching && <CorrectedSearch to={correctedTo} />}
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
