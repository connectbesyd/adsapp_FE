'use client';

import { isApiError } from '@adsapp/api';
import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useParams } from 'next/navigation';
import { RequireUser } from '@/components/require-user';
import { OrderDetailView } from '@/features/orders/orders-view';
import { useCancelOrder, useMyOrder } from '@/queries/account';

/** One order with its timeline (U-17). */
export default function OrderPage() {
  return (
    <RequireUser what="this order" title="Order">
      <Order />
    </RequireUser>
  );
}

function Order() {
  const { id } = useParams<{ id: string }>();
  const order = useMyOrder(id);
  const cancel = useCancelOrder(id);
  if (order.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (order.isError) {
    // Another account's order, or a malformed id (400 BAD_REQUEST): retrying won't help.
    if (isApiError(order.error, 'NOT_FOUND') || isApiError(order.error, 'BAD_REQUEST'))
      return <Card><ErrorState title="Order not found" body="It may belong to another account." /></Card>;
    return <Card><ErrorState body="This order couldn't be loaded." onRetry={() => void order.refetch()} /></Card>;
  }
  return <OrderDetailView order={order.data} onCancel={async (reason) => void (await cancel.mutateAsync(reason))} />;
}
