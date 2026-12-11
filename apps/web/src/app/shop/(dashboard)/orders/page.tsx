'use client';

import { useState } from 'react';
import { stateOf } from '@/components/require-user';
import { type BoardTab, type HistoryFilters, ShopOrdersView } from '@/features/shop-orders/shop-orders-views';
import { soundStore, useSoundOn } from '@/lib/chime';
import { useMoveOrder, useShopCtx, useShopOrders } from '@/queries/shop';

/** Orders board and history (S-11, S-12): GET /shop/orders. */
export default function ShopOrdersPage() {
  const { shop } = useShopCtx();
  const [tab, setTab] = useState<BoardTab>('placed');
  const [filters, setFilters] = useState<HistoryFilters>({ status: 'all', from: '', to: '' });
  const status = tab === 'placed' ? 'placed' : tab === 'active' ? 'active' : filters.status;
  const q = useShopOrders({ status, from: tab === 'history' ? filters.from : undefined, to: tab === 'history' ? filters.to : undefined });
  const move = useMoveOrder();
  const counts = q.data?.pages[0]?.counts;
  const sound = useSoundOn();
  return (
    <ShopOrdersView
      tab={tab}
      onTabChange={setTab}
      // The API's `active` includes new (placed) orders; "In progress" shows only accepted ones onwards (test report T-7).
      orders={(q.data?.pages.flatMap((p) => p.orders) ?? []).filter((o) => tab !== 'active' || o.status !== 'placed')}
      counts={counts ? { placed: counts.placed, active: Math.max(0, counts.active - counts.placed) } : { placed: 0, active: 0 }}
      state={stateOf(q)}
      filters={filters}
      onFiltersChange={setFilters}
      hasMore={!!q.hasNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
      onMove={async (o, s, reason) => void (await move.mutateAsync({ id: o.id, status: s, reason }))}
      soundOn={sound}
      onSoundChange={soundStore.set}
      takesOrders={shop.deliveryLive}
    />
  );
}
