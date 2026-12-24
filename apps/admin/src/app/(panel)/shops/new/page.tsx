'use client';

import { Card, ErrorState, Spinner } from '@adsapp/ui';
import { type NewShopList, NewShopsView } from '@/features/shops/shops-views';
import { useAct, useNewShops } from '@/lib/queries';
import { useAdminRole } from '@/lib/session';
import { moveShop } from '@/lib/shop-move';

type ListQuery = ReturnType<typeof useNewShops>;

function listOf(q: ListQuery, key: 'waiting' | 'recent'): NewShopList {
  return {
    shops: q.data?.pages.flatMap((p) => p[key]) ?? [],
    hasMore: !!q.hasNextPage,
    loadingMore: q.isFetchingNextPage,
    onLoadMore: () => void q.fetchNextPage(),
  };
}

/** New shops (A-04): each list pages on its own, 50 at a time. */
export default function NewShopsPage() {
  const waiting = useNewShops('waiting');
  const recent = useNewShops('recent');
  const role = useAdminRole()!;
  const act = useAct();
  if (waiting.isPending || recent.isPending) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (waiting.isError || recent.isError) {
    return <Card><ErrorState onRetry={() => { void waiting.refetch(); void recent.refetch(); }} /></Card>;
  }
  return (
    <NewShopsView
      waiting={listOf(waiting, 'waiting')}
      recent={listOf(recent, 'recent')}
      role={role}
      onMove={async (s, m, r) => void (await act(() => moveShop(s.id, m, r), ['new-shops', 'shops', 'overview'], `${s.name}: done`))}
    />
  );
}
