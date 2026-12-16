'use client';

import { type PublicShop } from '@adsapp/shared';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useLoginGate } from '@/features/auth/login-gate';
import { ReportSheet } from '@/features/report/report-sheet';
import { ShopView, type Tab } from '@/features/shop-page/shop-view';
import { track } from '@/lib/track';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { useClaimCoupon, useFollow } from '@/queries/actions';
import { useMoreShopItems, usePublicShop } from '@/queries/browse';

const TABS: Tab[] = ['offers', 'items', 'about'];

export function ShopPageClient({ initial }: { initial: PublicShop }) {
  const { data } = usePublicShop(initial.slug, initial);
  const shop = data ?? initial;
  const tabParam = useSearchParams().get('tab');
  const initialTab = TABS.includes(tabParam as Tab) ? (tabParam as Tab) : undefined;
  const { toggle, busyId } = useFollow();
  const { claim, claimingId } = useClaimCoupon();
  const { requireLogin } = useLoginGate();
  const [reporting, setReporting] = useState(false);
  const [wantMore, setWantMore] = useState(false);
  const more = useMoreShopItems(initial.slug, wantMore);
  const items = useMemo(() => {
    const seen = new Set<string>();
    return [...shop.items, ...(more.data?.pages.flatMap((pg) => pg.items) ?? [])].filter((i) => !seen.has(i.id) && seen.add(i.id));
  }, [shop.items, more.data]);
  const itemsHasMore = more.data ? more.hasNextPage : shop.itemsHasMore;

  useEffect(() => track('visit', initial.id), [initial.id]);

  return (
    <>
      <ShopView
        shop={shop}
        following={!!shop.isFollowing}
        followBusy={busyId === shop.id}
        onFollow={() => toggle(shop.id, !!shop.isFollowing)}
        onReport={() => requireLogin(() => setReporting(true), 'Log in to report a shop.')}
        onGetCoupon={(o) => o.coupon && claim({ couponId: o.coupon.id, offerId: o.id, shopId: shop.id })}
        claimingId={claimingId}
        onItemTap={(i) => track('item_click', shop.id, i.id)}
        items={items}
        initialTab={initialTab}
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
