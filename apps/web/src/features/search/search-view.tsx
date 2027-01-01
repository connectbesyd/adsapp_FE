'use client';

import { type FeedItem, type ShopCard } from '@adsapp/shared';
import { Button, Card, EmptyState, ErrorState, Skeleton, Tabs } from '@adsapp/ui';
import { SearchX } from 'lucide-react';
import { useState } from 'react';
import { CorrectedSearch } from '@/components/corrected-search';
import { POST_LIST } from '@/components/feed-post';
import { OfferCard } from '@/components/offer-card';
import { PageHeader } from '@/components/page-header';
import { ShopListCard } from '@/components/shop-list-card';
import { LiveSearch } from '@/components/shell/live-search';
import { LocationPrompt } from '@/features/location/location-prompt';
import { haversine } from '@/lib/format';

/** One result list's paging: the API sends 20 a page with `hasMore`. */
export interface SearchPaging {
  hasMore: boolean;
  loading: boolean;
  onLoad: () => void;
}

const NO_MORE: SearchPaging = { hasMore: false, loading: false, onLoad: () => undefined };

/** Search shops, offers and items near you (U-07). */
export function SearchView({
  q,
  origin,
  offers,
  shops,
  state,
  onRetry,
  onGetCoupon,
  claimingId = null,
  correctedTo,
  more = { offers: NO_MORE, shops: NO_MORE },
}: {
  q: string;
  origin: { lat: number; lng: number } | null;
  offers: FeedItem[];
  shops: ShopCard[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  onGetCoupon: (item: FeedItem) => void;
  /** The coupon being claimed: its button shows a spinner and can't be tapped twice. */
  claimingId?: string | null;
  /** The spelling each list was searched with, when nothing matched `q` itself. */
  correctedTo?: { offers?: string; shops?: string };
  /** Later pages of each list (the results are paged, never assumed complete). */
  more?: { offers: SearchPaging; shops: SearchPaging };
}) {
  const [tab, setTab] = useState<'offers' | 'shops'>('offers');
  if (!origin) return <LocationPrompt />;
  const tooShort = q.trim().length < 2;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Phones: the search box in the header's white block, the feed's look (22 Dec 2026);
          from md the top bar has the search. */}
      <PageHeader
        title={tooShort ? 'Search' : `Results for “${q}”`}
        // Its row goes with it from md, or the card keeps an empty gap at its foot.
        className="md:[&>:last-child]:hidden"
        below={
          <LiveSearch key={q} defaultValue={q} autoFocus={tooShort} hints />
        }
      />
      {tooShort ? (
        <Card>
          <EmptyState
            title="Search for a shop, offer or item"
            body="Type at least 2 letters, like “saree” or “cake”."
          />
        </Card>
      ) : (
        <>
          <Card className="px-4 pt-1 sm:px-[18px]">
            <Tabs
              label="Results"
              className="border-none"
              value={tab}
              onChange={setTab}
              items={[
                // A count only once the whole list is loaded: a first page's 20 isn't the total.
                {
                  value: 'offers',
                  label: 'Offers',
                  count: more.offers.hasMore ? undefined : offers.length,
                },
                {
                  value: 'shops',
                  label: 'Shops',
                  count: more.shops.hasMore ? undefined : shops.length,
                },
              ]}
            />
          </Card>
          {state === 'ready' && <CorrectedSearch to={correctedTo?.[tab]} />}
          {state === 'loading' ? (
            <Skeleton className="h-40" />
          ) : state === 'error' ? (
            <Card>
              <ErrorState onRetry={onRetry} />
            </Card>
          ) : (tab === 'offers' ? offers.length : shops.length) === 0 ? (
            <Card>
              <EmptyState
                icon={<SearchX className="size-6" />}
                title="Nothing found nearby"
                body="Try another word or a bigger radius."
              />
            </Card>
          ) : tab === 'offers' ? (
            <section aria-label="Offers" className={POST_LIST}>
              {offers.map((o) => (
                <OfferCard
                  key={o.offer.id}
                  item={o}
                  distanceM={haversine(origin, o.shop.location)}
                  onGetCoupon={onGetCoupon}
                  claiming={claimingId !== null && claimingId === o.coupon?.id}
                />
              ))}
              {more.offers.hasMore && (
                <Button
                  variant="outline"
                  size="lg"
                  loading={more.offers.loading}
                  onClick={more.offers.onLoad}
                >
                  Show more offers
                </Button>
              )}
            </section>
          ) : (
            <>
              <ul className="flex flex-col gap-3">
                {shops.map((s) => (
                  <li key={s.id}>
                    <ShopListCard shop={s} distanceM={haversine(origin, s.location)} />
                  </li>
                ))}
              </ul>
              {more.shops.hasMore && (
                <Button
                  variant="outline"
                  size="lg"
                  loading={more.shops.loading}
                  onClick={more.shops.onLoad}
                >
                  Show more shops
                </Button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
