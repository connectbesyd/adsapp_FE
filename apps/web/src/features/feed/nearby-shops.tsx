'use client';

import { Button, Card, ErrorState, Skeleton } from '@adsapp/ui';
import { ShopListCard } from '@/components/shop-list-card';
import { nextRadius, WidenRadius } from '@/components/widen-radius';
import { haversine, plural } from '@/lib/format';
import { type BrowseLocation, type Radius } from '@/lib/location';
import { useShopList } from '@/queries/browse';
import { type FeedFilters } from './feed-filters';

/** Fewer shops than this, with a bigger distance left: offer to look further. */
const FEW = 5;

/**
 * After the last post on home, or when there is none (owner, 25 Dec 2026): the shops near the
 * chosen location, nearest first, in the feed's category and "Open now". Mounted only once the
 * feed has ended, so the list isn't asked for before that.
 */
export function NearbyShops({
  location,
  radiusKm,
  filters,
  afterPosts,
}: {
  location: BrowseLocation;
  radiusKm: Radius;
  filters: Pick<FeedFilters, 'category' | 'openNow'>;
  /** There were posts above, so say that they ended. */
  afterPosts: boolean;
}) {
  const list = useShopList(location, radiusKm, {
    category: filters.category,
    openNow: filters.openNow,
  });
  const shops = list.data?.pages.flatMap((p) => p.items) ?? [];
  const further = nextRadius(radiusKm);

  if (list.isPending) {
    return (
      <div className="flex flex-col gap-2 sm:gap-3" aria-busy="true">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    );
  }
  if (list.isError) {
    return (
      <Card>
        <ErrorState onRetry={() => void list.refetch()} />
      </Card>
    );
  }
  if (shops.length === 0) {
    return further ? <WidenRadius title={`No shops within ${radiusKm} km`} to={further} /> : null;
  }
  return (
    <section aria-labelledby="nearby-shops" className="flex flex-col gap-2 sm:gap-3">
      <div className="px-1 pt-2">
        <h2 id="nearby-shops" className="text-lg font-bold">
          Shops near you
        </h2>
        <p className="text-muted text-sm">
          {afterPosts ? "You've seen all the offers here. " : ''}Nearest shops first.
        </p>
      </div>
      <ul className="flex flex-col gap-2 sm:gap-3">
        {shops.map((s) => (
          <li key={s.id}>
            <ShopListCard shop={s} distanceM={haversine(location, s.location)} />
          </li>
        ))}
      </ul>
      {list.hasNextPage && (
        <Button
          variant="outline"
          size="lg"
          loading={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}
        >
          Show more shops
        </Button>
      )}
      {further && !list.hasNextPage && shops.length < FEW && (
        <WidenRadius title={`Only ${plural(shops.length, 'shop')} nearby`} to={further} />
      )}
    </section>
  );
}
