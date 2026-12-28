'use client';

import { NotForRole } from '@/components/page-state';
import { PayoutsView } from '@/features/money/payouts-view';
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
  const due = useCreatorsDue();
  const payouts = useCreatorPayouts();
  const { record, cancel } = usePayoutActions();
  if (!role) return null;
  if (role === 'support') return <NotForRole title="Creator payouts" body="Managers and above see what creators are paid." />;
  return (
    <PayoutsView
      role={role}
      due={{ items: due.data?.pages.flatMap((p) => p.items) ?? [], ...listing(due) }}
      totals={due.data?.pages[0]}
      payouts={{ items: payouts.data?.pages.flatMap((p) => p.items) ?? [], ...listing(payouts) }}
      onRecord={record}
      onCancel={cancel}
    />
  );
}
