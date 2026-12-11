'use client';

import { type FeedItem, type ShopCard } from '@adsapp/shared';
import { Card, EmptyState, ErrorState, Skeleton, Tabs } from '@adsapp/ui';
import { SearchX } from 'lucide-react';
import { useState } from 'react';
import { OfferCard } from '@/components/offer-card';
import { PageHeader } from '@/components/page-header';
import { ShopListCard } from '@/components/shop-list-card';
import { SearchBox } from '@/components/shell/header';
import { LocationPrompt } from '@/features/location/location-prompt';
import { haversine } from '@/lib/format';

/** Search shops, offers and items near you (U-07). */
export function SearchView({
  q,
  origin,
  offers,
  shops,
  state,
  onRetry,
  onGetCoupon,
}: {
  q: string;
  origin: { lat: number; lng: number } | null;
  offers: FeedItem[];
  shops: ShopCard[];
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  onGetCoupon: (item: FeedItem) => void;
}) {
  const [tab, setTab] = useState<'offers' | 'shops'>('offers');
  if (!origin) return <LocationPrompt />;
  const tooShort = q.trim().length < 2;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title={tooShort ? 'Search' : `Results for “${q}”`} />
      <SearchBox className="px-4 md:hidden" autoFocus={tooShort} tone="onCanvas" />
      {tooShort ? (
        <Card>
          <EmptyState title="Search for a shop, offer or item" body="Type at least 2 letters, like “saree” or “cake”." />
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
                { value: 'offers', label: 'Offers', count: offers.length },
                { value: 'shops', label: 'Shops', count: shops.length },
              ]}
            />
          </Card>
          {state === 'loading' ? (
            <Skeleton className="h-40" />
          ) : state === 'error' ? (
            <Card>
              <ErrorState onRetry={onRetry} />
            </Card>
          ) : (tab === 'offers' ? offers.length : shops.length) === 0 ? (
            <Card>
              <EmptyState icon={<SearchX className="size-6" />} title="Nothing found nearby" body="Try another word or a bigger radius." />
            </Card>
          ) : tab === 'offers' ? (
            offers.map((o) => <OfferCard key={o.offer.id} item={o} distanceM={haversine(origin, o.shop.location)} onGetCoupon={onGetCoupon} />)
          ) : (
            <ul className="flex flex-col gap-3">
              {shops.map((s) => (
                <li key={s.id}>
                  <ShopListCard shop={s} distanceM={haversine(origin, s.location)} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
