'use client';

import { type PublicShop } from '@adsapp/shared';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { ReportSheet } from '@/features/report/report-sheet';
import { focusedItemIds } from '@/features/shop-page/item-link';
import { ShopView, type Tab } from '@/features/shop-page/shop-view';
import { track } from '@/lib/track';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { useClaimCoupon, useFollow } from '@/queries/actions';
import { useMoreShopItems, usePublicShop } from '@/queries/browse';

const TABS: Tab[] = ['offers', 'items', 'about'];

export function ShopPageClient({ initial }: { initial: PublicShop }) {
  const params = useSearchParams();
  return (
    <ShopPageBody initial={initial} tabParam={params.get('tab')} itemParam={params.get('item')} />
  );
}

export function ShopPageBody({
  initial,
  tabParam,
  itemParam,
}: {
  initial: PublicShop;
  tabParam: string | null;
  itemParam: string | null;
}) {
  const { data } = usePublicShop(initial.slug, initial);
  const shop = data ?? initial;
  // "Order item" under an offer's photo: open the items at these (22 Dec 2026).
  const focusItems = useMemo(() => focusedItemIds(itemParam), [itemParam]);
  const initialTab = TABS.includes(tabParam as Tab)
    ? (tabParam as Tab)
    : focusItems.length > 0
      ? 'items'
      : undefined;
  const { toggle, busyId } = useFollow();
  const { claim, claimingId } = useClaimCoupon();
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState(false);
  const [wantMore, setWantMore] = useState(false);
  // An item past the first 50: load the next pages until it shows.
  const focusLater =
    focusItems.length > 0 &&
    shop.itemsHasMore &&
    !shop.items.some((i) => focusItems.includes(i.id));
  const more = useMoreShopItems(initial.slug, wantMore || focusLater);
  const items = useMemo(() => {
    const seen = new Set<string>();
    return [...shop.items, ...(more.data?.pages.flatMap((pg) => pg.items) ?? [])].filter(
      (i) => !seen.has(i.id) && seen.add(i.id),
    );
  }, [shop.items, more.data]);
  const itemsHasMore = more.data ? more.hasNextPage : shop.itemsHasMore;

  const focusFound = items.some((i) => focusItems.includes(i.id));
  const { hasNextPage, isFetching, fetchNextPage } = more;
  useEffect(() => {
    if (focusLater && !focusFound && hasNextPage && !isFetching) void fetchNextPage();
  }, [focusLater, focusFound, hasNextPage, isFetching, fetchNextPage]);

  useEffect(() => track('visit', initial.id), [initial.id]);

  return (
    <>
      <ShopView
        shop={shop}
        following={!!shop.isFollowing}
        followBusy={busyId === shop.id}
        onFollow={() => toggle(shop.id, !!shop.isFollowing)}
        onReport={() => requireLogin(() => setReporting(true), 'Log in to report a shop.')}
        onGetCoupon={(o) =>
          o.coupon && claim({ couponId: o.coupon.id, offerId: o.id, shopId: shop.id })
        }
        claimingId={claimingId}
        onItemTap={(i) => track('item_click', shop.id, i.id)}
        items={items}
        initialTab={initialTab}
        focusItems={focusItems}
        itemsHasMore={itemsHasMore}
        loadingMoreItems={more.isFetching}
        onLoadMoreItems={() => (wantMore ? void more.fetchNextPage() : setWantMore(true))}
      />
      <ReportSheet
        open={reporting}
        onClose={() => setReporting(false)}
        target={{ type: 'shop', id: shop.id, name: shop.name }}
        onSubmit={sendReport}
        uploadPhoto={uploadReportPhoto}
      />
    </>
  );
}
