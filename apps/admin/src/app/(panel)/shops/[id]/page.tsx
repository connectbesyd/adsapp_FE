'use client';

import { useParams } from 'next/navigation';
import { PageFailed, PageLoading } from '@/components/page-state';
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
  if (q.isPending) return <PageLoading title="Shop" back={{ href: '/shops', label: 'Back to shops' }} kind="detail" />;
  if (q.isError) return <PageFailed title="Shop" back={{ href: '/shops', label: 'Back to shops' }} onRetry={() => void q.refetch()} />;
  return <ShopDetailView shop={q.data} role={role} onMove={async (m, r) => void (await act(() => moveShop(id, m, r), ['shop', 'shops', 'new-shops', 'overview'], 'Done'))} />;
}
