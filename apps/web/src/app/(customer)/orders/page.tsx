'use client';

import { useState } from 'react';
import { RequireUser, stateOf } from '@/components/require-user';
import { type OrderListFilter, OrdersListView } from '@/features/orders/orders-view';
import { useMyOrders } from '@/queries/account';

/** Your orders (U-17): GET /me/orders. */
export default function OrdersPage() {
  return (
    <RequireUser what="your orders" title="Your orders">
      <Orders />
    </RequireUser>
  );
}

function Orders() {
  const [filter, setFilter] = useState<OrderListFilter>('active');
  const q = useMyOrders(filter);
  return (
    <OrdersListView
      filter={filter}
      onFilterChange={setFilter}
      orders={q.data?.pages.flatMap((p) => p.orders) ?? []}
      state={stateOf(q)}
      hasMore={!!q.hasNextPage}
      onLoadMore={() => void q.fetchNextPage()}
      onRetry={() => void q.refetch()}
    />
  );
}
