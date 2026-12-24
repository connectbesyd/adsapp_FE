'use client';

import { type SavedOffer, type SavedShop, imageSrcSet } from '@adsapp/shared';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Img,
  Spinner,
  Tabs,
} from '@adsapp/ui';
import { Bookmark, Store, TicketPercent } from '@/components/solid-icons';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { PageHeader } from '@/components/page-header';
import { When } from '@/components/when';
import { CouponArt } from '@/features/coupons/coupon-art';
import { endsIn } from '@/lib/format';

export type SavedTab = 'offers' | 'shops';

/** One saved list's loading state, as the page hands it over. */
export interface SavedList<T> {
  items: T[];
  pending: boolean;
  error: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  onMore: () => void;
  onRetry: () => void;
}

/**
 * Saved offers and shops (U-39): a private list. Ended offers and paused
 * shops stay until removed, greyed and not linked.
 */
export function SavedView({
  tab,
  onTab,
  offers,
  shops,
  busyId,
  onRemoveOffer,
  onRemoveShop,
}: {
  tab: SavedTab;
  onTab: (tab: SavedTab) => void;
  offers: SavedList<SavedOffer>;
  shops: SavedList<SavedShop>;
  busyId: string | null;
  onRemoveOffer: (o: SavedOffer) => void;
  onRemoveShop: (s: SavedShop) => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader
        title="Saved"
        subtitle="Only you can see what you save."
        back={{ href: '/profile', label: 'Back to profile' }}
      />
      <Tabs
        label="Saved lists"
        value={tab}
        onChange={onTab}
        items={[
          { value: 'offers', label: 'Offers' },
          { value: 'shops', label: 'Shops' },
        ]}
      />
      {tab === 'offers' ? (
        <ListBody
          list={offers}
          empty={
            <EmptyState
              icon={<Bookmark className="size-6" />}
              title="No saved offers yet"
              body="Tap the bookmark on an offer to keep it here."
              action={
                <Link href="/" className="text-primary-ink font-semibold hover:underline">
                  Browse offers
                </Link>
              }
            />
          }
          render={(o) => (
            <OfferRow
              key={o.offer.id}
              item={o}
              busy={busyId === o.offer.id}
              onRemove={() => onRemoveOffer(o)}
            />
          )}
        />
      ) : (
        <ListBody
          list={shops}
          empty={
            <EmptyState
              icon={<Store className="size-6" />}
              title="No saved shops yet"
              body="Tap Save on a shop page to keep it here."
              action={
                <Link href="/shops" className="text-primary-ink font-semibold hover:underline">
                  Explore shops
                </Link>
              }
            />
          }
          render={(s) => (
            <ShopRow key={s.id} shop={s} busy={busyId === s.id} onRemove={() => onRemoveShop(s)} />
          )}
        />
      )}
    </div>
  );
}

function ListBody<T>({
  list,
  empty,
  render,
}: {
  list: SavedList<T>;
  empty: ReactNode;
  render: (item: T) => ReactNode;
}) {
  if (list.pending) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  }
  if (list.error && list.items.length === 0) {
    return (
      <Card>
        <ErrorState onRetry={list.onRetry} />
      </Card>
    );
  }
  if (list.items.length === 0) return <Card>{empty}</Card>;
  return (
    <div className="flex flex-col gap-4">
      <Card className="divide-line flex flex-col divide-y">{list.items.map(render)}</Card>
      {list.hasMore && (
        <Button
          variant="outline"
          className="self-center"
          loading={list.loadingMore}
          onClick={list.onMore}
        >
          Show more
        </Button>
      )}
    </div>
  );
}

function RemoveButton({
  busy,
  onRemove,
  name,
}: {
  busy: boolean;
  onRemove: () => void;
  name: string;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={busy}
      onClick={onRemove}
      aria-label={`Remove ${name} from saved`}
      className="shrink-0"
    >
      Remove
    </Button>
  );
}

function OfferRow({
  item,
  busy,
  onRemove,
}: {
  item: SavedOffer;
  busy: boolean;
  onRemove: () => void;
}) {
  const { offer, shop, available } = item;
  const href = `/s/${shop.slug}/offers/${offer.id}`;
  const thumb =
    offer.kind === 'coupon' ? (
      <CouponArt size="mini" design={offer.couponDesign} discountLabel={offer.discountLabel} />
    ) : offer.poster ? (
      <Img
        src={offer.poster.sizes.sm}
        alt=""
        className="aspect-[4/5] w-20 rounded-[8px] object-cover"
        loading="lazy"
      />
    ) : (
      <span className="bg-canvas text-muted flex aspect-[4/5] w-20 items-center justify-center rounded-[8px]">
        <TicketPercent className="size-6" aria-hidden />
      </span>
    );
  return (
    <div className="flex items-center gap-3 p-4 sm:p-[18px]">
      <div className={available ? 'shrink-0' : 'shrink-0 opacity-50'}>
        {available ? (
          <Link href={href} tabIndex={-1}>
            {thumb}
          </Link>
        ) : (
          thumb
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={available ? 'solid' : 'neutral'}>{offer.discountLabel}</Badge>
          {available ? (
            <span className="text-muted text-sm">
              <When>{endsIn(offer.validTo)}</When>
            </span>
          ) : (
            <Badge tone="warning">Ended</Badge>
          )}
        </div>
        {available ? (
          <Link href={href} className="line-clamp-2 leading-snug font-semibold hover:underline">
            {offer.title}
          </Link>
        ) : (
          <p className="text-muted line-clamp-2 leading-snug font-semibold">{offer.title}</p>
        )}
        <p className="text-muted truncate text-sm">{shop.name}</p>
      </div>
      <RemoveButton busy={busy} onRemove={onRemove} name={offer.title} />
    </div>
  );
}

function ShopRow({
  shop,
  busy,
  onRemove,
}: {
  shop: SavedShop;
  busy: boolean;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-3 p-4 sm:p-[18px]">
      <Avatar src={shop.logo?.sizes.sm} srcSet={imageSrcSet(shop.logo)} name={shop.name} />
      <div className="min-w-0 flex-1">
        {shop.isLive ? (
          <Link
            href={`/s/${shop.slug}`}
            className="line-clamp-2 font-semibold break-words hover:underline"
          >
            {shop.name}
          </Link>
        ) : (
          <p className="text-muted flex flex-wrap items-center gap-2 font-semibold">
            {shop.name} <Badge tone="warning">Not available now</Badge>
          </p>
        )}
        <p className="text-muted truncate text-sm">
          {[shop.category?.name, shop.addressLine].filter(Boolean).join(' · ') || 'Shop'}
        </p>
      </div>
      <RemoveButton busy={busy} onRemove={onRemove} name={shop.name} />
    </div>
  );
}
