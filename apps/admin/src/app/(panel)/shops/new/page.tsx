'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { NewShopsView } from '@/features/shops/shops-views';
import { useAct, useNewShops } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';
import { moveShop } from '@/lib/shop-move';

/** New shops (A-04). */
export default function NewShopsPage() {
  const q = useNewShops();
  const role = useAdminRole()!;
  const act = useAct();
  if (q.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (q.isError) return <Card><ErrorState onRetry={() => void q.refetch()} /></Card>;
  return <NewShopsView data={q.data} role={role} onMove={async (s, m, r) => void (await act(() => moveShop(s.id, m, r), ['new-shops', 'shops', 'overview'], `${s.name}: done`))} />;
}
