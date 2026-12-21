'use client';

import { type Category, type ShopCard } from '@adsapp/shared';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Notice,
  Segmented,
  Select,
  Skeleton,
} from '@adsapp/ui';
import {
  Bike,
  CalendarClock,
  ChevronDown,
  Clock3,
  List,
  Map as MapIcon,
  Store,
} from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { ShopListCard } from '@/components/shop-list-card';
import { LocationPrompt } from '@/features/location/location-prompt';
import { env } from '@/lib/env';
import { haversine, plural } from '@/lib/format';
import { type FeedFilters } from '@/features/feed/feed-filters';
import { shopSort } from '@/queries/browse';

/** Shops near you, list or map (U-06). Nearest first; the server orders them. */
export function ShopsView({
  origin,
  shops,
  categories,
  filters,
  onFiltersChange,
  state,
  hasMore,
  loadingMore,
  onLoadMore,
  onRetry,
}: {
  origin: { lat: number; lng: number } | null;
  shops: ShopCard[];
  categories: Category[];
  filters: FeedFilters;
  onFiltersChange: (patch: Partial<FeedFilters>) => void;
  state: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  const [mode, setMode] = useState<'list' | 'map'>('list');
  if (!origin) return <LocationPrompt />;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title={
          filters.appointments
            ? 'Book a token nearby'
            : filters.delivery
              ? 'Home delivery nearby'
              : 'Shops near you'
        }
        actions={
          <Segmented
            label="View"
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              {
                value: 'list',
                label: (
                  <span className="flex items-center gap-1.5">
                    <List className="size-4" aria-hidden />
                    List
                  </span>
                ),
              },
              {
                value: 'map',
                label: (
                  <span className="flex items-center gap-1.5">
                    <MapIcon className="size-4" aria-hidden />
                    Map
                  </span>
                ),
              },
            ]}
          />
        }
      />
      <Card className="flex flex-wrap items-center gap-2 p-3 sm:p-4">
        <Select
          aria-label="Category"
          className="border-line h-9 w-auto min-w-48 text-sm pointer-coarse:h-11"
          value={filters.category ?? ''}
          onChange={(e) => onFiltersChange({ category: e.target.value || null })}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
        <Chip
          selected={filters.openNow}
          onClick={() => onFiltersChange({ openNow: !filters.openNow })}
          icon={<Clock3 className="size-4" aria-hidden />}
        >
          Open now
        </Chip>
        <Chip
          selected={filters.appointments}
          onClick={() => onFiltersChange({ appointments: !filters.appointments })}
          icon={<CalendarClock className="size-4" aria-hidden />}
        >
          Book a token
        </Chip>
        <Chip
          selected={filters.delivery}
          onClick={() => onFiltersChange({ delivery: !filters.delivery })}
          icon={<Bike className="size-4" aria-hidden />}
        >
          Home delivery
        </Chip>
      </Card>

      {mode === 'map' && !env.googleMapsKey && (
        <Notice tone="info" title="The map needs a Google Maps key">
          Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY (PRD §10). Showing the list instead.
        </Notice>
      )}

      {state === 'loading' ? (
        <>
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </>
      ) : state === 'error' ? (
        <Card>
          <ErrorState onRetry={onRetry} />
        </Card>
      ) : shops.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Store className="size-6" />}
            title={
              filters.appointments
                ? 'No shops take bookings here yet'
                : filters.delivery
                  ? 'No shops deliver here yet'
                  : 'No shops found here'
            }
            body="Try a bigger radius or clear the filters."
            action={
              filters.category || filters.openNow || filters.appointments || filters.delivery ? (
                <Button
                  variant="soft"
                  onClick={() =>
                    onFiltersChange({
                      category: null,
                      openNow: false,
                      appointments: false,
                      delivery: false,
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
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm" aria-live="polite">
              <span className="text-ink font-semibold">
                {plural(shops.length, 'shop')}
                {hasMore && '+'}
              </span>
              <span className="text-muted">
                {' · '}
                {shopSort(filters.sort) === 'newest' ? 'newest first' : 'nearest first'}
              </span>
            </p>
            <label className="text-primary-ink relative inline-flex items-center text-sm font-semibold">
              <span aria-hidden>Sort:&nbsp;</span>
              <select
                aria-label="Sort shops"
                className="focus-visible:ring-primary/30 h-9 cursor-pointer appearance-none rounded-sm bg-transparent pr-5 font-semibold focus:outline-none focus-visible:ring-2 pointer-coarse:h-11"
                value={shopSort(filters.sort)}
                onChange={(e) =>
                  onFiltersChange({ sort: e.target.value === 'newest' ? 'newest' : 'distance' })
                }
              >
                <option value="distance">Distance</option>
                <option value="newest">Newest</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 size-4" aria-hidden />
            </label>
          </div>
          <ul className="flex flex-col gap-3">
            {shops.map((s) => (
              <li key={s.id}>
                <ShopListCard
                  shop={s}
                  distanceM={haversine(origin, s.location)}
                  action={filters.delivery && !filters.appointments ? 'order' : 'book'}
                />
              </li>
            ))}
            {hasMore && (
              <Button variant="outline" size="lg" loading={loadingMore} onClick={onLoadMore}>
                Show more shops
              </Button>
            )}
          </ul>
        </>
      )}
    </div>
  );
}
