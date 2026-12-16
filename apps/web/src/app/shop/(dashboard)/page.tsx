'use client';

import { shopOrderPageSchema, type ShopOrderPage } from '@adsapp/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ShopHomeView } from '@/features/shop-dashboard/home-view';
import { useRecentRedemptions, useShopCtx } from '@/queries/shop';

/** Dashboard home (S-03): GET /shop (status card), active orders, today's redemptions. */
export default function ShopHomePage() {
  const { client, role, shop } = useShopCtx();
  const active = useQuery({
    queryKey: ['shop-orders', shop.id, { status: 'active', home: true }],
    enabled: shop.deliveryLive,
    queryFn: () => client.get<ShopOrderPage>('/shop/orders', { query: { status: 'active', limit: 10 }, schema: shopOrderPageSchema }),
    refetchInterval: 15_000,
  });
  const redemptions = useRecentRedemptions();
  // "Goes live at …": the worker flips the shop at goLiveAt. Read it again then
  // (and every 30 s after, in case the worker is late) so the card doesn't stay on "Any moment now".
  const qc = useQueryClient();
  const goLiveAt = shop.statusCard.status === 'going_live' && shop.statusCard.goLiveAt ? new Date(shop.statusCard.goLiveAt).getTime() : null;
  useEffect(() => {
    if (goLiveAt === null) return;
    const refreshShop = () => void qc.invalidateQueries({ queryKey: ['owner-shop'] });
    let poll: number | undefined;
    const first = window.setTimeout(() => {
      refreshShop();
      poll = window.setInterval(refreshShop, 30_000);
    }, Math.max(0, goLiveAt - Date.now()) + 5_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(poll);
    };
  }, [goLiveAt, qc]);
  return (
    <ShopHomeView
      shop={shop}
      role={role}
      activeOrders={active.data?.orders ?? null}
      newOrders={active.data?.counts.placed ?? 0}
      // The API's `active` count includes new (placed) orders; the list is capped at 10 (test report T-7).
      inProgress={active.data ? Math.max(0, active.data.counts.active - active.data.counts.placed) : 0}
      redemptionsToday={redemptions.data?.todayCount ?? 0}
    />
  );
}
