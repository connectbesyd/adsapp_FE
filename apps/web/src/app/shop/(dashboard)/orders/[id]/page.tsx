'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useParams } from 'next/navigation';
import { ShopOrderDetailView } from '@/features/shop-orders/shop-orders-views';
import { useMoveOrder, useShopOrder } from '@/queries/shop';

export default function ShopOrderPage() {
  const { id } = useParams<{ id: string }>();
  const order = useShopOrder(id);
  const move = useMoveOrder();
  if (order.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (order.isError) return <Card><ErrorState onRetry={() => void order.refetch()} /></Card>;
  return <ShopOrderDetailView order={order.data} onMove={async (s, reason) => void (await move.mutateAsync({ id, status: s, reason }))} />;
}
