'use client';

import { NotForRole } from '@/components/page-state';
import { PayoutsView } from '@/features/money/payouts-view';
import { useListSearch } from '@/lib/list-search';
import { useCreatorPayouts, useCreatorsDue, usePayoutActions } from '@/lib/payouts';
import { useAdminRole } from '@/lib/session';

const listing = (q: { isPending: boolean; isError: boolean; hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown; refetch: () => unknown }) => ({
  state: q.isPending ? ('loading' as const) : q.isError ? ('error' as const) : ('ready' as const),
  hasMore: q.hasNextPage,
  loadingMore: q.isFetchingNextPage,
  onLoadMore: () => void q.fetchNextPage(),
  onRetry: () => void q.refetch(),
});

/** Creator payouts: who is due money, and what was paid. Not for support. */
export default function PayoutsPage() {
  const role = useAdminRole();
  const search = useListSearch();
  // The same request as `due` until something is searched.
  const everyone = useCreatorsDue('');
  const due = useCreatorsDue(search.q);
  const payouts = useCreatorPayouts(search.q);
  const { record, cancel } = usePayoutActions();
  if (!role) return null;
  if (role === 'support') return <NotForRole title="Creator payouts" body="Managers and above see what creators are paid." />;
  return (
    <PayoutsView
      role={role}
      due={{ items: due.data?.pages.flatMap((p) => p.items) ?? [], ...listing(due), search: search.of(due) }}
      totals={everyone.data?.pages[0]}
      payouts={{ items: payouts.data?.pages.flatMap((p) => p.items) ?? [], ...listing(payouts), search: search.of(payouts) }}
      onRecord={record}
      onCancel={cancel}
    />
  );
}
