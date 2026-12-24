'use client';

import { isApiError } from '@adsapp/api';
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
  // "In progress" = accepted onwards, paged by the server (`in_progress`), so a page never looks empty while more exist.
  const status = tab === 'placed' ? 'placed' : tab === 'active' ? 'in_progress' : filters.status;
  const q = useShopOrders({ status, from: tab === 'history' ? filters.from : undefined, to: tab === 'history' ? filters.to : undefined });
  const move = useMoveOrder();
  const counts = q.data?.pages[0]?.counts;
  const sound = useSoundOn();
  return (
    <ShopOrdersView
      tab={tab}
      onTabChange={setTab}
      orders={q.data?.pages.flatMap((p) => p.orders) ?? []}
      counts={counts ? { placed: counts.placed, active: Math.max(0, counts.active - counts.placed) } : { placed: 0, active: 0 }}
      state={stateOf(q)}
      filters={filters}
      onFiltersChange={setFilters}
      hasMore={!!q.hasNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
      errorText={isApiError(q.error, 'VALIDATION_FAILED') ? q.error.issues.map((i) => i.message).join(' ') || undefined : undefined}
      onMove={async (o, s, reason) => void (await move.mutateAsync({ id: o.id, status: s, reason }))}
      soundOn={sound}
      onSoundChange={soundStore.set}
      takesOrders={shop.deliveryLive}
    />
  );
}
