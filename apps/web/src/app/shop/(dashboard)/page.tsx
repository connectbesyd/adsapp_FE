'use client';

import { indiaDate, shopOrderPageSchema, type ShopOrderPage } from '@adsapp/shared';
import { useQuery } from '@tanstack/react-query';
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
  const today = indiaDate();
  return (
    <ShopHomeView
      shop={shop}
      role={role}
      activeOrders={active.data?.orders ?? null}
      newOrders={active.data?.counts.placed ?? 0}
      redemptionsToday={redemptions.data?.redemptions.filter((r) => indiaDate(new Date(r.redeemedAt)) === today) ?? []}
    />
  );
}
