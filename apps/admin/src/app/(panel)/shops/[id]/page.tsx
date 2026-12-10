'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { useParams } from 'next/navigation';
import { ShopDetailView } from '@/features/shops/shops-views';
import { useAct, useShop } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';
import { moveShop } from '@/lib/shop-move';

/** One shop (A-05). */
export default function ShopDetailPage() {
  const { id } = useParams<{ id: string }>();
  const q = useShop(id);
  const role = useAdminRole()!;
  const act = useAct();
  if (q.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (q.isError) return <Card><ErrorState onRetry={() => void q.refetch()} /></Card>;
  return <ShopDetailView shop={q.data} role={role} onMove={async (m, r) => void (await act(() => moveShop(id, m, r), ['shop', 'shops', 'new-shops', 'overview'], 'Done'))} />;
}
